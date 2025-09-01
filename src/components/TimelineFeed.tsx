import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, User, HandHeart, Users, Clock, MessageCircle, Heart, Share2, MoreHorizontal, Bookmark, DollarSign, Handshake, Filter, X, Search, Facebook, Twitter, Instagram, MessageCircle as TelegramIcon, Wrench, Gavel } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import LocationSearch from "./LocationSearch";
import { formatRupiah } from '@/lib/utils';
import { useNegotiationStore } from "@/lib/negotiationStore";
import { generateUniqueCode } from "@/lib/uniqueCodeUtils";

interface TimelinePost {
  id: string;
  unique_id?: string; // Unique identifier for helper/requester posts
  type: 'assignment_posted' | 'bid_placed' | 'session_created' | 'helper_available' | 'requester_needs_help' | 'group_activity';
  user_id: string;
  user_name: string;
  user_avatar?: string;
  content: string;
  subject?: string;
  location?: string;
  price?: number;
  price_type?: string;
  created_at: string;
  likes: number;
  comments: number;
  bids?: number;
  is_liked?: boolean;
  is_my_post?: boolean;
  is_bookmarked?: boolean;
  status?: string; // 'MEET DEMAND' when deal is accepted
}

interface FilterOptions {
  subjects: string[];
  postTypes: string[];
  priceRange: [number, number];
  location: string;
  showHelpers: boolean;
  showRequesters: boolean;
}

export default function TimelineFeed() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { storePost } = useNegotiationStore();
  const [posts, setPosts] = useState<TimelinePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<FilterOptions>({
    subjects: [],
    postTypes: [],
    priceRange: [0, 1000000],
    location: '',
    showHelpers: true,
    showRequesters: true,
  });

  const availableSubjects = [
    "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science",
    "Engineering", "Economics", "Psychology", "History", "Literature",
    "Languages", "Art", "Music", "Business", "Statistics", "Programming",
    "Web Development", "Mobile Development", "Data Science", "Machine Learning"
  ];

  const postTypes = [
    { value: 'helper_available', label: 'Helper Tersedia', icon: HandHeart, color: 'text-green-600' },
    { value: 'requester_needs_help', label: 'Requester Butuh Bantuan', icon: Users, color: 'text-orange-600' },
    { value: 'assignment_posted', label: 'Tugas', icon: User, color: 'text-blue-600' },
    { value: 'session_created', label: 'Sesi', icon: Clock, color: 'text-purple-600' },
    { value: 'group_activity', label: 'Aktivitas Kelompok', icon: Users, color: 'text-indigo-600' },
  ];

  const pricingTypeSuffix: Record<string, string> = {
    free: '',
    hourly: '/jam',
    daily: '/hari',
    weekly: '/minggu',
    monthly: '/bulan',
    per_event: '/event',
    per_session: '/sesi',
    per_activity: '/aktivitas',
    voluntary: '',
    fixed: '',
  };

  // Generate unique ID for helper/requester posts
  const generateUniqueId = (type: 'helper' | 'requester', userId: string, subject?: string): string => {
    const timestamp = Date.now().toString(36);
    const userIdShort = userId.substring(0, 4);
    const subjectCode = subject ? subject.substring(0, 3).toUpperCase() : 'GEN';
    const typeCode = type === 'helper' ? 'H' : 'R';
    return `${typeCode}${subjectCode}${userIdShort}${timestamp}`.toUpperCase();
  };

  useEffect(() => {
    fetchTimelinePosts();
  }, [user, profile]);

  // Listen for localStorage changes to refresh timeline when deals are accepted
  useEffect(() => {
    const handleStorageChange = () => {
      fetchTimelinePosts();
    };

    const handleTimelineRefresh = () => {
      fetchTimelinePosts();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('timelineRefresh', handleTimelineRefresh);
    
    // Also check for changes every 2 seconds to catch local updates
    const interval = setInterval(() => {
      fetchTimelinePosts();
    }, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('timelineRefresh', handleTimelineRefresh);
      clearInterval(interval);
    };
  }, [user]);

  const fetchTimelinePosts = async () => {
    try {
      setRefreshing(true);
      // Fetch posts from Supabase
      const { data, error } = await supabase
        .from('timeline_posts')
        .select('*')
        .order('created_at', { ascending: false });
      let timelinePosts = data || [];
      
      console.log('📋 Fetched timeline posts:', timelinePosts);
      
      // Check for posts with unique_id and store them in negotiation store
      const postsWithUniqueId = timelinePosts?.filter(post => post.unique_id) || [];
      console.log('🔑 Posts with unique_id:', postsWithUniqueId);
      
      // Store existing posts in negotiation store for unique code lookup
      postsWithUniqueId.forEach(post => {
        if (post.unique_id && (post.type === 'helper_available' || post.type === 'requester_needs_help')) {
          const type = post.type === 'helper_available' ? 'helper' : 'requester';
          const postDataForStore = {
            type: type as 'helper' | 'requester',
            userId: post.user_id,
            subject: post.subject || '',
            description: post.content,
            location: post.location || 'Location not available',
            price: post.price,
            priceType: post.price_type || 'unknown',
            userName: post.user_name,
            timestamp: new Date(post.created_at).getTime(),
          };
          
          // Store the post data with the existing unique_id
          storePost(post.unique_id, postDataForStore);
          console.log('💾 Stored existing post data for unique code:', post.unique_id);
        }
      });
      // If no posts in DB, use demo data
      if (!timelinePosts.length) {
        timelinePosts = [
          {
            id: '1',
            unique_id: 'HMATUSER1ABC123',
            type: 'helper_available',
            user_id: 'user1',
            user_name: 'Sari Wijaya',
            user_avatar: '',
            content: 'Ahli dalam kalkulus dan aljabar linear. Tersedia untuk sesi bimbingan.',
            subject: 'Mathematics',
            location: 'Jakarta, Indonesia',
            price: 50000,
            price_type: 'hourly',
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
            likes: Math.floor(Math.random() * 10),
            comments: Math.floor(Math.random() * 5),
            bids: Math.floor(Math.random() * 8),
            is_liked: Math.random() > 0.7,
            is_my_post: false,
            is_bookmarked: Math.random() > 0.8
          },
          {
            id: '2',
            unique_id: 'RPROUSER2DEF456',
            type: 'requester_needs_help',
            user_id: 'user2',
            user_name: 'Ahmad Rahman',
            user_avatar: '',
            content: 'Butuh bantuan dengan proyek React. Mencari seseorang yang dapat menjelaskan konsep dengan jelas.',
            subject: 'Programming',
            location: 'Bandung, Indonesia',
            price: 75000,
            price_type: 'hourly',
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
            likes: 7,
            comments: 3,
            bids: 0,
            is_liked: true,
            is_my_post: false,
            is_bookmarked: true
          }
        ];
        
        // Store demo posts in negotiation store
        timelinePosts.forEach(post => {
          if (post.unique_id && (post.type === 'helper_available' || post.type === 'requester_needs_help')) {
            const type = post.type === 'helper_available' ? 'helper' : 'requester';
            const postDataForStore = {
              type: type as 'helper' | 'requester',
              userId: post.user_id,
              subject: post.subject || '',
              description: post.content,
              location: post.location || 'Location not available',
              price: post.price,
              priceType: post.price_type || 'unknown',
              userName: post.user_name,
              timestamp: new Date(post.created_at).getTime(),
            };
            
            // Store the post data with the existing unique_id
            storePost(post.unique_id, postDataForStore);
            console.log('💾 Stored demo post data for unique code:', post.unique_id);
          }
        });
      }
      // Update all posts with current profile names from database
      // This ensures all posts show the most up-to-date profile names
      for (let i = 0; i < timelinePosts.length; i++) {
        const post = timelinePosts[i];
        
        // Skip demo users (user1, user2)
        if (post.user_id === 'user1' || post.user_id === 'user2') {
          continue;
        }
        
        // For real users, fetch their current profile data from database
        try {
          const { data: postUserProfile } = await supabase
            .from('profiles')
            .select('full_name, avatar_url, location_address')
            .eq('user_id', post.user_id)
            .single();
          
          if (postUserProfile?.full_name) {
            // Update the post with current profile data
            timelinePosts[i] = {
              ...post,
              user_name: postUserProfile.full_name,
              user_avatar: postUserProfile.avatar_url || post.user_avatar,
              location: postUserProfile.location_address || post.location
            };
            console.log(`Updated post for user ${post.user_id}: ${post.user_name} → ${postUserProfile.full_name}`);
          }
        } catch (error) {
          console.log('Could not fetch profile for user:', post.user_id, error);
        }
      }

      // Mark posts as user's own posts, check bookmark status, and update user data
      if (user) {
        const userBookmarks = JSON.parse(localStorage.getItem('user_bookmarks') || '[]');
        const userBookmarkIds = userBookmarks
          .filter((bookmark: any) => bookmark.user_id === user.id)
          .map((bookmark: any) => bookmark.post_id);

        timelinePosts = timelinePosts.map(post => {
          const isMyPost = post.user_id === user.id;
          
          // For current user's posts, use their profile data
          if (isMyPost) {
            return {
              ...post,
              user_name: profile?.full_name || post.user_name,
              user_avatar: profile?.avatar_url || post.user_avatar,
              location: profile?.location_address || post.location,
              is_my_post: true,
              is_bookmarked: userBookmarkIds.includes(post.id)
            };
          }
          
          // For other users' posts, keep their original data but ensure it's not the current user's old data
          return {
            ...post,
            is_my_post: false,
            is_bookmarked: userBookmarkIds.includes(post.id)
          };
        });
      }

      // Check for posts with "MEET DEMAND" status from localStorage
      const timelinePostsWithStatus = JSON.parse(localStorage.getItem('timelinePosts') || '[]');
      timelinePosts = timelinePosts.map(post => {
        const matchingPost = timelinePostsWithStatus.find((lp: any) => lp.uniqueCode === post.unique_id);
        if (matchingPost && matchingPost.status === 'MEET DEMAND') {
          return { ...post, status: 'MEET DEMAND' };
        }
        return post;
      });

      setPosts(timelinePosts);
    } catch (error) {
      console.error('Error fetching timeline posts:', error);
      toast({
        title: "Error",
        description: "Gagal memuat postingan timeline",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 2. Provide a helper for creating a new post in Supabase:
  const createTimelinePost = async (postData: Omit<TimelinePost, 'id' | 'created_at' | 'likes' | 'comments' | 'bids' | 'is_liked' | 'is_my_post' | 'is_bookmarked'>) => {
    // Generate unique ID for helper/requester posts
    let postDataWithUniqueId = postData;
    if (postData.type === 'helper_available' || postData.type === 'requester_needs_help') {
      const type = postData.type === 'helper_available' ? 'helper' : 'requester';
      
      // Store post data in negotiation store for unique code lookup
      const postDataForStore = {
        type: type as 'helper' | 'requester',
        userId: postData.user_id,
        subject: postData.subject || '',
        description: postData.content,
        location: postData.location || 'Location not available',
        price: postData.price,
        priceType: postData.price_type || 'unknown',
        userName: postData.user_name,
        timestamp: Date.now(),
      };
      
      // Generate the unique code first
      const uniqueCode = generateUniqueCode(postDataForStore);
      
      // Store the post data with this unique code
      storePost(uniqueCode, postDataForStore);
      
      // Use the same unique code for the database
      postDataWithUniqueId = { ...postData, unique_id: uniqueCode };
      
      // Debug logging
      console.log('🔍 Creating helper/requester post with unique ID:', {
        type: postData.type,
        user_id: postData.user_id,
        subject: postData.subject,
        unique_id: uniqueCode,
        fullPostData: postDataWithUniqueId
      });
    }

    console.log('📝 Inserting post data:', postDataWithUniqueId);

    const { data, error } = await supabase
      .from('timeline_posts')
      .insert([postDataWithUniqueId])
      .select();

    if (error) {
      console.error('❌ Error creating post:', error);
      toast({
        title: 'Error',
        description: 'Gagal membuat postingan',
        variant: 'destructive',
      });
      return false;
    }

    console.log('✅ Post created successfully:', data);
    await fetchTimelinePosts();
    return true;
  };

  const handleLike = async (postId: string) => {
    setPosts(prev => prev.map(post => 
      post.id === postId 
        ? { ...post, is_liked: !post.is_liked, likes: post.is_liked ? post.likes - 1 : post.likes + 1 }
        : post
    ));
  };

  const handleComment = (postId: string) => {
    navigate(`/messages?post=${postId}`);
  };

  const handleBookmark = async (post: TimelinePost) => {
    if (!user) {
      toast({
        title: "Autentikasi Diperlukan",
        description: "Silakan masuk untuk bookmark postingan",
        variant: "destructive",
      });
      return;
    }

    try {
      // Get existing bookmarks from localStorage
      const existingBookmarks = JSON.parse(localStorage.getItem('user_bookmarks') || '[]');
      console.log('Existing bookmarks:', existingBookmarks);
      console.log('Current post:', post);
      console.log('Current user:', user);
      
      if (post.is_bookmarked) {
        // Remove bookmark
        const updatedBookmarks = existingBookmarks.filter((bookmark: any) => 
          !(bookmark.post_id === post.id && bookmark.user_id === user.id)
        );
        localStorage.setItem('user_bookmarks', JSON.stringify(updatedBookmarks));
        
        // Dispatch custom event to notify BookmarkList
        window.dispatchEvent(new CustomEvent('bookmarksUpdated'));
        
        // Update local state
        setPosts(prev => prev.map(p => 
          p.id === post.id 
            ? { ...p, is_bookmarked: false }
            : p
        ));

        toast({
          title: "Bookmark Dihapus",
          description: "Postingan dihapus dari bookmark Anda",
        });
      } else {
        // Add bookmark
        const newBookmark = {
          id: `bookmark-${Date.now()}`,
          user_id: user.id,
          post_id: post.id,
          bookmarked_user_id: post.user_id,
          bookmarked_user_name: post.user_name,
          bookmarked_user_avatar: post.user_avatar,
          subject: post.subject,
          location: post.location,
          price: post.price,
          price_type: post.price_type,
          type: post.type === 'helper_available' ? 'helper' : 'requester',
          bookmarked_at: new Date().toISOString(),
          bio: post.content,
          major: post.subject
        };
        
        const updatedBookmarks = [...existingBookmarks, newBookmark];
        console.log('New bookmark being added:', newBookmark);
        console.log('Updated bookmarks:', updatedBookmarks);
        localStorage.setItem('user_bookmarks', JSON.stringify(updatedBookmarks));
        
        // Dispatch custom event to notify BookmarkList
        window.dispatchEvent(new CustomEvent('bookmarksUpdated'));
        
        // Update local state
        setPosts(prev => prev.map(p => 
          p.id === post.id 
            ? { ...p, is_bookmarked: true }
            : p
        ));

        toast({
          title: "Bookmark Ditambahkan",
          description: "Postingan ditambahkan ke bookmark Anda",
        });
      }
    } catch (error) {
      console.error('Error bookmarking post:', error);
      toast({
        title: "Error",
        description: "Gagal bookmark postingan",
        variant: "destructive",
      });
    }
  };

  const handleBid = (post: TimelinePost) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to place bids",
        variant: "destructive",
      });
      return;
    }
    navigate(`/create-session?helper=${post.user_id}&subject=${post.subject}`);
  };

  const handleDeal = (post: TimelinePost) => {
    // SIMPLE AND CLEAN LOGIC
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to make a deal",
        variant: "destructive",
      });
      return;
    }

    // Check if user is trying to bid on their own post
    if (post.user_id === user.id) {
      toast({
        title: "Cannot Bid on Own Post",
        description: "You cannot make a bid on your own post",
        variant: "destructive",
      });
      return;
    }

    // Get unique code for negotiation
    const uniqueCode = post.unique_id || post.id;
    
    // STORE POST DATA IN LOCALSTORAGE FOR NEGOTIATION PAGE
    const postDataForNegotiation = {
      id: post.id,
      unique_id: post.unique_id,
      user_id: post.user_id,
      user_name: post.user_name,
      content: post.content,
      subject: post.subject,
      location: post.location,
      price: post.price,
      price_type: post.price_type,
      created_at: post.created_at,
      type: post.type
    };
    
    // Store in localStorage so negotiation page can access it
    localStorage.setItem('currentNegotiationPost', JSON.stringify(postDataForNegotiation));
    
    // NAVIGATE TO NEGOTIATION PAGE
    const negotiationUrl = `/negotiation?code=${uniqueCode}`;
    console.log('🔍 NEGO BUTTON CLICKED - Navigating to:', negotiationUrl);
    
    // Use window.location.href for immediate navigation
    window.location.href = negotiationUrl;
  };

  const handleShare = (platform: string, post: TimelinePost) => {
    const postUrl = `${window.location.origin}/post/${post.id}`;
    const postText = `${post.content}\n\n${post.subject ? `Subject: ${post.subject}` : ''}\n${post.location ? `Location: ${post.location}` : ''}\n${post.price ? `Price: ${formatRupiah(post.price)}${pricingTypeSuffix[post.price_type || '']}` : ''}\n\nCheck out this post on Symbiote!`;
    
    let shareUrl = '';
    
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}&quote=${encodeURIComponent(postText)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(postText)}&url=${encodeURIComponent(postUrl)}`;
        break;
      case 'threads':
        // Threads uses Instagram's sharing mechanism
        shareUrl = `https://www.instagram.com/?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(postText)}`;
        break;
      case 'instagram':
        // Instagram doesn't support direct URL sharing, so we'll copy to clipboard
        navigator.clipboard.writeText(postText + '\n' + postUrl);
        toast({
          title: "Link Disalin",
          description: "Link telah disalin ke clipboard. Anda dapat menempelkannya di Instagram Story atau caption.",
        });
        return;
      case 'telegram':
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(postText)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(postText + '\n' + postUrl)}`;
        break;
      default:
        return;
    }
    
    window.open(shareUrl, '_blank', 'width=600,height=400');
    
    toast({
      title: "Berbagi Berhasil",
      description: `Postingan dibagikan ke ${platform.charAt(0).toUpperCase() + platform.slice(1)}`,
    });
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const postDate = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - postDate.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const getPostIcon = (type: TimelinePost['type']) => {
    switch (type) {
      case 'assignment_posted':
      case 'requester_needs_help':
        return <Users className="h-4 w-4 text-orange-600" />;
      case 'helper_available':
        return <HandHeart className="h-4 w-4 text-green-600" />;
      case 'bid_placed':
        return <MessageCircle className="h-4 w-4 text-blue-600" />;
      case 'group_activity':
        return <Users className="h-4 w-4 text-indigo-600" />;
      default:
        return <User className="h-4 w-4 text-gray-600" />;
    }
  };

  const getPostBadgeColor = (type: TimelinePost['type']) => {
    switch (type) {
      case 'assignment_posted':
      case 'requester_needs_help':
        return 'bg-orange-100 text-orange-800';
      case 'helper_available':
        return 'bg-green-100 text-green-800';
      case 'bid_placed':
        return 'bg-blue-100 text-blue-800';
      case 'group_activity':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleSubjectToggle = (subject: string) => {
    setActiveFilters(prev => ({
      ...prev,
      subjects: prev.subjects.includes(subject)
        ? prev.subjects.filter(s => s !== subject)
        : [...prev.subjects, subject]
    }));
  };

  const handlePostTypeToggle = (postType: string) => {
    setActiveFilters(prev => ({
      ...prev,
      postTypes: prev.postTypes.includes(postType)
        ? prev.postTypes.filter(t => t !== postType)
        : [...prev.postTypes, postType]
    }));
  };

  const clearAllFilters = () => {
    setActiveFilters({
      subjects: [],
      postTypes: [],
      priceRange: [0, 1000000],
      location: '',
      showHelpers: true,
      showRequesters: true,
    });
  };

  const filteredPosts = posts.filter(post => {
    // Subject filter
    if (activeFilters.subjects.length > 0 && post.subject && !activeFilters.subjects.includes(post.subject)) {
      return false;
    }

    // Post type filter
    if (activeFilters.postTypes.length > 0 && !activeFilters.postTypes.includes(post.type)) {
      return false;
    }

    // Price range filter
    if (post.price && (post.price < activeFilters.priceRange[0] || post.price > activeFilters.priceRange[1])) {
      return false;
    }

    // Location filter
    if (activeFilters.location && post.location && !post.location.toLowerCase().includes(activeFilters.location.toLowerCase())) {
      return false;
    }

    // Helper/Requester filter
    if (!activeFilters.showHelpers && post.type === 'helper_available') {
      return false;
    }
    if (!activeFilters.showRequesters && (post.type === 'requester_needs_help' || post.type === 'assignment_posted' || post.type === 'group_activity')) {
      return false;
    }

    return true;
  });

  const activeFilterCount = 
    activeFilters.subjects.length + 
    activeFilters.postTypes.length + 
    (activeFilters.location ? 1 : 0) + 
    (activeFilters.priceRange[0] > 0 || activeFilters.priceRange[1] < 1000000 ? 1 : 0);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-3 bg-gray-200 rounded w-20"></div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Filters */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Feed Timeline</h3>
        <div className="flex items-center space-x-2">
          <Button 
            variant={showFilters ? "default" : "outline"}
            size="sm" 
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-1"
          >
            <Filter className="h-4 w-4" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeFilterCount}
              </Badge>
            )}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchTimelinePosts}
            disabled={refreshing}
          >
            {refreshing ? 'Memperbarui...' : 'Segarkan'}
          </Button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-blue-800">
              <div className="flex items-center">
                <Filter className="h-5 w-5 mr-2" />
                Filter Timeline
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearAllFilters}
                className="text-blue-600 hover:text-blue-800"
              >
                Hapus Semua
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Post Types */}
            <div>
              <Label className="text-blue-800 font-medium">Jenis Postingan</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {postTypes.map((type) => (
                  <Badge
                    key={type.value}
                    variant={activeFilters.postTypes.includes(type.value) ? "default" : "outline"}
                    className={`cursor-pointer ${
                      activeFilters.postTypes.includes(type.value) 
                        ? 'bg-blue-600 hover:bg-blue-700' 
                        : 'hover:bg-blue-50'
                    }`}
                    onClick={() => handlePostTypeToggle(type.value)}
                  >
                    <type.icon className="h-3 w-3 mr-1" />
                    {type.label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Subjects - Only show for assignment-related post types */}
            {(activeFilters.postTypes.includes('assignment_posted') || activeFilters.postTypes.includes('group_activity')) && (
              <div>
                <Label className="text-blue-800 font-medium">Mata Pelajaran</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {availableSubjects.map((subject) => (
                    <Badge
                      key={subject}
                      variant={activeFilters.subjects.includes(subject) ? "default" : "outline"}
                      className={`cursor-pointer ${
                        activeFilters.subjects.includes(subject) 
                          ? 'bg-blue-600 hover:bg-blue-700' 
                          : 'hover:bg-blue-50'
                      }`}
                      onClick={() => handleSubjectToggle(subject)}
                    >
                      {subject}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Price Range */}
            <div>
              <Label className="text-blue-800 font-medium">
                Rentang Harga: {formatRupiah(activeFilters.priceRange[0])} - {formatRupiah(activeFilters.priceRange[1])}
              </Label>
              <Slider
                value={activeFilters.priceRange}
                onValueChange={(value) => setActiveFilters(prev => ({ ...prev, priceRange: value as [number, number] }))}
                max={1000000}
                min={0}
                step={10000}
                className="mt-2"
              />
            </div>

            {/* Location */}
            <div>
              <LocationSearch
                value={activeFilters.location}
                onChange={(value) => setActiveFilters(prev => ({ ...prev, location: value }))}
                placeholder="Cari berdasarkan kota atau lokasi..."
                label="Lokasi"
              />
            </div>

            {/* Toggle Options */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="showHelpers"
                  checked={activeFilters.showHelpers}
                  onCheckedChange={(checked) => setActiveFilters(prev => ({ ...prev, showHelpers: checked as boolean }))}
                />
                <Label htmlFor="showHelpers" className="text-blue-800">Tampilkan Helper</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="showRequesters"
                  checked={activeFilters.showRequesters}
                  onCheckedChange={(checked) => setActiveFilters(prev => ({ ...prev, showRequesters: checked as boolean }))}
                />
                <Label htmlFor="showRequesters" className="text-blue-800">Tampilkan Requester</Label>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Showing {filteredPosts.length} of {posts.length} posts</span>
        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-blue-600 hover:text-blue-800"
          >
            Clear Filters
          </Button>
        )}
      </div>

      {/* Timeline Posts */}
      {filteredPosts.map((post) => (
        <Card key={post.id} className={`hover:shadow-md transition-shadow ${
          post.type === 'helper_available' 
            ? 'bg-green-50 border-green-200' 
            : post.type === 'requester_needs_help' || post.type === 'assignment_posted'
            ? 'bg-orange-50 border-orange-200'
            : 'bg-white'
        }`}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={post.user_avatar} />
                  <AvatarFallback>
                    {post.user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold">{post.user_name}</span>
                    {post.is_my_post && (
                      <Badge variant="outline" className="text-xs">You</Badge>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatTimeAgo(post.created_at)}</span>
                    {post.location && (
                      <>
                        <MapPin className="h-3 w-3" />
                        <span>{post.location}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {getPostIcon(post.type)}
                <Badge className={`text-xs ${getPostBadgeColor(post.type)}`}>
                  {post.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Badge>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            <p className="text-sm">{post.content}</p>
            
            {post.subject && (
              <div className="flex items-center space-x-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{post.subject}</span>
              </div>
            )}
            
            {post.price && (
              <div className="flex items-center space-x-2 text-sm">
                <span className="font-medium text-green-600">
                  {post.price_type === 'free' ? 'Free' : 
                   post.price_type === 'voluntary' ? 'Voluntary Contributions' :
                   `${formatRupiah(post.price)}${pricingTypeSuffix[post.price_type || '']}`
                  }
                </span>
                {post.bids && post.bids > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {post.bids} bids
                  </Badge>
                )}
              </div>
            )}
            
            {/* MEET DEMAND Status */}
            {post.status === 'MEET DEMAND' && (
              <div className="flex items-center space-x-2">
                <Badge className="bg-green-100 text-green-800 border-green-300">
                  <Handshake className="h-3 w-3 mr-1" />
                  MEET DEMAND
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Deal accepted - Payment pending
                </span>
              </div>
            )}
            
            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-3 border-t">
              <div className="flex items-center space-x-4">
                {/* Unique ID badge for helper/requester posts */}
                {(() => {
                  const shouldShowBadge = (post.type === 'helper_available' || post.type === 'requester_needs_help') && post.unique_id;
                  console.log('🎯 Badge check for post:', {
                    postId: post.id,
                    type: post.type,
                    unique_id: post.unique_id,
                    shouldShowBadge
                  });
                  
                  if (shouldShowBadge) {
                    return (
                      <Badge
                        variant="secondary"
                        className="text-xs font-mono cursor-pointer hover:bg-blue-100"
                        onClick={() => {
                          navigator.clipboard.writeText(post.unique_id);
                          toast({
                            title: "ID Copied!",
                            description: `Unique ID ${post.unique_id} copied to clipboard`,
                          });
                        }}
                        title="Click to copy unique ID"
                      >
                        {post.unique_id}
                      </Badge>
                    );
                  }
                  return null;
                })()}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleLike(post.id)}
                  className={`flex items-center space-x-1 ${post.is_liked ? 'text-red-500' : 'text-muted-foreground'}`}
                >
                  <Heart className={`h-4 w-4 ${post.is_liked ? 'fill-current' : ''}`} />
                  <span>{post.likes}</span>
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleComment(post.id)}
                  className="flex items-center space-x-1 text-muted-foreground"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{post.comments}</span>
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex items-center space-x-1 text-muted-foreground"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>Share</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => handleShare('facebook', post)}>
                      <Facebook className="h-4 w-4 mr-2 text-blue-600" />
                      Facebook
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleShare('twitter', post)}>
                      <Twitter className="h-4 w-4 mr-2 text-blue-400" />
                      X (Twitter)
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleShare('threads', post)}>
                      <Instagram className="h-4 w-4 mr-2 text-black" />
                      Threads
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleShare('instagram', post)}>
                      <Instagram className="h-4 w-4 mr-2 text-pink-600" />
                      Instagram
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleShare('telegram', post)}>
                      <TelegramIcon className="h-4 w-4 mr-2 text-blue-500" />
                      Telegram
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleShare('whatsapp', post)}>
                      <MessageCircle className="h-4 w-4 mr-2 text-green-600" />
                      WhatsApp
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleBookmark(post)}
                  className={`flex items-center space-x-1 ${post.is_bookmarked ? 'text-blue-500' : 'text-muted-foreground'}`}
                >
                  <Bookmark className={`h-4 w-4 ${post.is_bookmarked ? 'fill-current' : ''}`} />
                  <span>{post.is_bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                </Button>

                 {/* Nego/Meet Demand Button */}
                 {post.status === 'MEET DEMAND' ? (
                   <Button
                     variant="outline"
                     size="sm"
                     disabled
                     className="flex items-center space-x-1 bg-green-100 text-green-800 border-green-300 cursor-not-allowed"
                   >
                     <Handshake className="h-4 w-4" />
                     <span>Meet Demand</span>
                   </Button>
                 ) : (
                   <Button
                     variant="default"
                     size="sm"
                     onClick={() => handleDeal(post)}
                     className="flex items-center space-x-1 bg-orange-600 text-white hover:bg-orange-700 font-bold mr-2"
                   >
                     <Wrench className="h-4 w-4" />
                     <span>NEGO</span>
                   </Button>
                 )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      
      {filteredPosts.length === 0 && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            {activeFilterCount > 0 
              ? "No posts match your current filters. Try adjusting your search criteria."
              : "No posts yet. Be the first to share!"
            }
          </p>
          {activeFilterCount > 0 && (
            <Button 
              variant="outline" 
              onClick={clearAllFilters}
              className="mt-4"
            >
              Clear All Filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
} 