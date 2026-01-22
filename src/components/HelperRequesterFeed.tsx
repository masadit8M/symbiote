import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, User, HandHeart, Users, Clock, MessageCircle, Heart, Share2, Bookmark, DollarSign, Plus, Filter, X, Search, Copy, Check, Gavel } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import LocationSearch from "./LocationSearch";
import { formatRupiah } from '@/lib/utils';
import { generateUniqueCode, decodeUniqueCode, getPostDetailsFromCode } from '@/lib/uniqueCodeUtils';
import { useNegotiationStore } from '@/lib/negotiationStore';

interface TimelinePost {
  id: string;
  unique_id?: string;
  type: 'helper_available' | 'requester_needs_help';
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
}

interface FilterOptions {
  postTypes: string[];
  priceRange: [number, number];
  location: string;
  showHelpers: boolean;
  showRequesters: boolean;
}

export default function HelperRequesterFeed() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { storePost } = useNegotiationStore();
  const [posts, setPosts] = useState<TimelinePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [activeFilters, setActiveFilters] = useState<FilterOptions>({
    postTypes: [],
    priceRange: [0, 1000000],
    location: '',
    showHelpers: true,
    showRequesters: true,
  });

  // Form state for creating new posts
  const [postType, setPostType] = useState<'helper_available' | 'requester_needs_help'>('helper_available');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [useCustomCategory, setUseCustomCategory] = useState(false);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [priceType, setPriceType] = useState('hourly');
  const [priceAmount, setPriceAmount] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const availableCategories = [
    "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science",
    "Engineering", "Economics", "Psychology", "History", "Literature",
    "Languages", "Art", "Music", "Business", "Statistics", "Programming",
    "Web Development", "Mobile Development", "Data Science", "Machine Learning",
    "Tukang Listrik", "Tukang Ledeng", "Tukang Reparasi Serba Bisa", "Tukang Kayu",
    "Tukang Batu", "Tukang Sumur", "Tukang Pompa Air", "Tukang Serabutan",
    "Tukang Kebun", "Pembersih Rumah", "Pembersih Kolam", "Pembersih Kaca",
    "Pekerja Paruh Waktu", "Pekerja Kafe/Restoran Lepas", "Sopir Sewa",
    "Pemandu Camping/Hiking/Gunung", "Pemandu Rekreasi", "Penyelenggara Acara",
    "Pemandu Wisata", "Satpam/Keamanan", "Koki/Pembuat Roti/Pastry",
    "Kurir Pengiriman", "Joki Burung", "Penonton Berbayar", "Pemandu Sorak",
    "Pelayan", "Agen Tiket", "Makelar", "Resepsionis",
    "Lawyer", "Legal Assistance", "Consultant", "Legal Aid",
    "Mediator", "Notary", "Dance", "Singing", "Quran Recitation",
    "Sports", "Literacy", "Robotics", "Coding", "Comic Book Creation"
  ];

  const pricingTypes = [
    { value: "free", label: "Free", suffix: "" },
    { value: "hourly", label: "Per Hour", suffix: "/hour" },
    { value: "daily", label: "Per Day", suffix: "/day" },
    { value: "weekly", label: "Per Week", suffix: "/week" },
    { value: "monthly", label: "Per Month", suffix: "/month" },
    { value: "per_event", label: "Per Event", suffix: "/event" },
    { value: "per_session", label: "Per Session", suffix: "/session" },
    { value: "per_activity", label: "Per Activity", suffix: "/activity" },
    { value: "voluntary", label: "Voluntary Contribution", suffix: "" },
    { value: "fixed", label: "Fixed Price", suffix: "" },
  ];



  useEffect(() => {
    fetchTimelinePosts();
  }, [user, profile]);

  const fetchTimelinePosts = async () => {
    try {
      setLoading(true);
      // Fetch posts from Supabase
      const { data, error } = await supabase
        .from('timeline_posts')
        .select('*')
        .in('type', ['helper_available', 'requester_needs_help'])
        .order('created_at', { ascending: false });

      let timelinePosts = data || [];

      console.log('📋 Fetched helper/requester posts:', timelinePosts);

      // Store existing posts in negotiation store for unique code lookup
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
          console.log('💾 Stored existing helper/requester post data for unique code:', post.unique_id);
        }
      });

      // If no posts in DB, use demo data
      if (!timelinePosts.length) {
        timelinePosts = [
          {
            id: '1',
            unique_id: 'HPEMUSER1ABC123',
            type: 'helper_available',
            user_id: 'user1',
            user_name: 'atya parker',
            user_avatar: '',
            content: "I'm available as a helper for Pemandu Wisata. bromo",
            subject: 'Pemandu Wisata',
            location: 'Malang',
            price: 300000,
            price_type: 'daily',
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 11).toISOString(),
            likes: 0,
            comments: 0,
            bids: 0,
            is_liked: false,
            is_my_post: false,
            is_bookmarked: false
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
            console.log('💾 Stored demo helper/requester post data for unique code:', post.unique_id);
          }
        });
      }

      // Remove posts that have completed and released payments (session finished)
      try {
        const localSessionsRaw = localStorage.getItem('paymentSessions') || '[]';
        const localSessions = JSON.parse(localSessionsRaw);
        const releasedCodes = new Set(
          (Array.isArray(localSessions) ? localSessions : [])
            .filter((s: any) => s?.uniqueCode && (s.status === 'released'))
            .map((s: any) => s.uniqueCode)
        );
        if (releasedCodes.size > 0) {
          timelinePosts = timelinePosts.filter(p => !p.unique_id || !releasedCodes.has(p.unique_id));
        }
      } catch { }

      // Update all posts with current profile names from database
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
            timelinePosts[i] = {
              ...post,
              user_name: postUserProfile.full_name,
              user_avatar: postUserProfile.avatar_url || post.user_avatar,
              location: postUserProfile.location_address || post.location
            };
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

          return {
            ...post,
            is_my_post: false,
            is_bookmarked: userBookmarkIds.includes(post.id)
          };
        });
      }

      setPosts(timelinePosts);
    } catch (error) {
      console.error('Error fetching timeline posts:', error);
      toast({
        title: "Error",
        description: "Failed to load timeline posts",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Determine if NEGO should be disabled for a post based on deal/payment status
  const isNegoDisabledForPost = (post: TimelinePost): boolean => {
    if (!post.unique_id) return false;
    try {
      const negotiationsRaw = localStorage.getItem('multiBidderNegotiations') || '[]';
      const negotiations = JSON.parse(negotiationsRaw);
      const negotiation = (Array.isArray(negotiations) ? negotiations : [])
        .find((n: any) => n?.postUniqueCode === post.unique_id);
      if (!negotiation) return false;
      if (negotiation.status !== 'deal_made') return false;

      const sessionsRaw = localStorage.getItem('paymentSessions') || '[]';
      const sessions = JSON.parse(sessionsRaw);
      const session = (Array.isArray(sessions) ? sessions : [])
        .find((s: any) => s?.uniqueCode === post.unique_id);
      if (!session) return false;

      if (session.status === 'funded' || session.status === 'released') return true;

      if (session.status === 'awaiting_payment') {
        const createdAt = new Date(session.created_at || Date.now());
        const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
        const withinThreeDays = (Date.now() - createdAt.getTime()) < threeDaysMs;
        return withinThreeDays; // disabled within 3 days; re-enabled after
      }
    } catch { }
    return false;
  };

  // Check if a post has a deal made (for CLOSED badge display)
  const isPostClosed = (post: TimelinePost): boolean => {
    if (!post.unique_id) return false;
    try {
      const negotiationsRaw = localStorage.getItem('multiBidderNegotiations') || '[]';
      const negotiations = JSON.parse(negotiationsRaw);
      const negotiation = (Array.isArray(negotiations) ? negotiations : [])
        .find((n: any) => n?.postUniqueCode === post.unique_id);
      return negotiation?.status === 'deal_made';
    } catch { }
    return false;
  };

  const createTimelinePost = async (postData: Omit<TimelinePost, 'id' | 'created_at' | 'likes' | 'comments' | 'bids' | 'is_liked' | 'is_my_post' | 'is_bookmarked'>) => {
    // Generate unique ID for helper/requester posts
    let postDataWithUniqueId = postData;
    if (postData.type === 'helper_available' || postData.type === 'requester_needs_help') {
      const type = postData.type === 'helper_available' ? 'helper' : 'requester';
      const uniqueId = generateUniqueCode({
        type,
        userId: postData.user_id,
        subject: postData.subject || '',
        description: postData.content,
        location: postData.location || '',
        price: postData.price || undefined,
        priceType: postData.price_type || 'fixed',
        userName: postData.user_name
      });
      postDataWithUniqueId = { ...postData, unique_id: uniqueId };

      // Store the post data in Zustand store for retrieval by unique code
      storePost(uniqueId, {
        type,
        userId: postData.user_id,
        subject: postData.subject || '',
        description: postData.content,
        location: postData.location || '',
        price: postData.price || undefined,
        priceType: postData.price_type || 'fixed',
        userName: postData.user_name,
        timestamp: Date.now()
      });

      console.log('🔍 Creating helper/requester post with unique ID:', {
        type: postData.type,
        user_id: postData.user_id,
        subject: postData.subject,
        unique_id: uniqueId,
        fullPostData: postDataWithUniqueId
      });
    }

    const { data, error } = await supabase
      .from('timeline_posts')
      .insert([postDataWithUniqueId])
      .select();

    if (error) {
      console.error('❌ Error creating post:', error);
      toast({
        title: 'Error',
        description: 'Failed to create post',
        variant: 'destructive',
      });
      return false;
    }

    console.log('✅ Post created successfully:', data);
    await fetchTimelinePosts();
    return true;
  };

  const handleCreatePost = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to create a post",
        variant: "destructive",
      });
      return;
    }

    const finalCategory = useCustomCategory ? customCategory.trim() : category.trim();
    if (!finalCategory) {
      toast({
        title: "Validation Error",
        description: "Please select or enter a category",
        variant: "destructive",
      });
      return;
    }

    if (!description.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in the description",
        variant: "destructive",
      });
      return;
    }

    if (priceType !== 'free' && priceType !== 'voluntary' && !priceAmount.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter price amount",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const finalCategory = useCustomCategory ? customCategory.trim() : category.trim();
      const postData = {
        type: postType,
        user_id: user.id,
        user_name: profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        user_avatar: profile?.avatar_url || '',
        content: description,
        subject: finalCategory,
        location: location || profile?.location_address || 'Unknown',
        price: priceAmount ? parseFloat(priceAmount) : null,
        price_type: priceType,
      };

      const success = await createTimelinePost(postData);

      if (success) {
        toast({
          title: "Success",
          description: "Post created successfully and added to timeline",
        });

        // Reset form
        setCategory('');
        setCustomCategory('');
        setUseCustomCategory(false);
        setDescription('');
        setLocation('');
        setPriceAmount('');
        setShowCreateDialog(false);
      }
    } catch (error) {
      console.error('Error creating post:', error);
      toast({
        title: "Error",
        description: "Failed to create post",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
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
        title: "Authentication Required",
        description: "Please sign in to bookmark posts",
        variant: "destructive",
      });
      return;
    }

    try {
      const existingBookmarks = JSON.parse(localStorage.getItem('user_bookmarks') || '[]');

      if (post.is_bookmarked) {
        const updatedBookmarks = existingBookmarks.filter((bookmark: any) =>
          !(bookmark.post_id === post.id && bookmark.user_id === user.id)
        );
        localStorage.setItem('user_bookmarks', JSON.stringify(updatedBookmarks));

        window.dispatchEvent(new CustomEvent('bookmarksUpdated'));

        setPosts(prev => prev.map(p =>
          p.id === post.id
            ? { ...p, is_bookmarked: false }
            : p
        ));

        toast({
          title: "Bookmark Removed",
          description: "Post removed from your bookmarks",
        });
      } else {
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
        localStorage.setItem('user_bookmarks', JSON.stringify(updatedBookmarks));

        window.dispatchEvent(new CustomEvent('bookmarksUpdated'));

        setPosts(prev => prev.map(p =>
          p.id === post.id
            ? { ...p, is_bookmarked: true }
            : p
        ));

        toast({
          title: "Bookmark Added",
          description: "Post added to your bookmarks",
        });
      }
    } catch (error) {
      console.error('Error bookmarking post:', error);
      toast({
        title: "Error",
        description: "Failed to bookmark post",
        variant: "destructive",
      });
    }
  };

  const handleChat = (post: TimelinePost) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to send messages",
        variant: "destructive",
      });
      return;
    }
    navigate(`/messages?user=${post.user_id}`);
  };

  const handleNego = (post: TimelinePost) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to start negotiation",
        variant: "destructive",
      });
      return;
    }

    // Navigate to negotiation page with the unique code
    if (post.unique_id) {
      // Store post data in localStorage for negotiation page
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
        type: post.type,
        source: 'helper_requester' as 'assignment_mentoring' | 'helper_requester'
      };

      // Store in localStorage so negotiation page can access it
      localStorage.setItem('currentNegotiationPost', JSON.stringify(postDataForNegotiation));

      // Navigate to negotiation page
      const negotiationUrl = `/negotiation?code=${post.unique_id}`;
      console.log('🔍 NEGO BUTTON CLICKED (HelperRequesterFeed) - Navigating to:', negotiationUrl);

      // Use window.location.href for immediate navigation
      window.location.href = negotiationUrl;
    } else {
      toast({
        title: "Error",
        description: "Unique code not available for this post",
        variant: "destructive",
      });
    }
  };

  const handleShare = (post: TimelinePost) => {
    const postUrl = `${window.location.origin}/post/${post.id}`;
    const postText = `${post.content}\n\n${post.subject ? `Category: ${post.subject}` : ''}\n${post.location ? `Location: ${post.location}` : ''}\n${post.price ? `Price: ${formatRupiah(post.price)}${pricingTypes.find(t => t.value === post.price_type)?.suffix || ''}` : ''}\n\nCheck out this post on our platform!`;

    if (navigator.share) {
      navigator.share({
        title: 'Helper/Requester Post',
        text: postText,
        url: postUrl,
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(`${postText}\n${postUrl}`);
      toast({
        title: "Link Copied",
        description: "Post link copied to clipboard",
      });
    }
  };

  const handleCopyUniqueCode = async (uniqueCode: string) => {
    try {
      // Copy the unique code
      await navigator.clipboard.writeText(uniqueCode);
      setCopiedCode(uniqueCode);

      // Try to decode and show additional info
      const decoded = decodeUniqueCode(uniqueCode);
      let description = `Unique code "${uniqueCode}" copied to clipboard`;

      if (decoded) {
        description += `\n\nDetail: ${decoded.type === 'helper' ? 'Helper' : 'Requester'} - ${decoded.subject} - ${decoded.location}`;
        if (decoded.price) {
          description += ` - ${formatRupiah(decoded.price)}${pricingTypes.find(t => t.value === decoded.priceType)?.suffix || ''}`;
        }
      }

      toast({
        title: "Code Copied",
        description: description,
      });

      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedCode(null);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy code:', error);
      toast({
        title: "Error",
        description: "Failed to copy unique code",
        variant: "destructive",
      });
    }
  };



  const formatPricing = (type: string, amount: number | null) => {
    if (!amount) return "Contact for pricing";
    const typeObj = pricingTypes.find(t => t.value === type);
    return `${formatRupiah(amount)}${typeObj ? typeObj.suffix : ''}`;
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-20 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Helper/Requester</h1>
          <p className="text-muted-foreground">
            Showing {posts.length} of {posts.length} posts
          </p>
        </div>

        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="h-4 w-4 mr-2" />
              Create Post
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Helper/Requester Post</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label>Type</Label>
                <Select value={postType} onValueChange={(value: any) => setPostType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="helper_available">
                      <div className="flex items-center">
                        <HandHeart className="h-4 w-4 mr-2" />
                        I'm Available as Helper
                      </div>
                    </SelectItem>
                    <SelectItem value="requester_needs_help">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-2" />
                        I Need Help (Requester)
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Category</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="preset-category"
                      name="category-type"
                      checked={!useCustomCategory}
                      onChange={() => setUseCustomCategory(false)}
                      className="h-4 w-4"
                    />
                    <label htmlFor="preset-category" className="text-sm">Select from list</label>
                  </div>
                  {!useCustomCategory && (
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableCategories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="custom-category"
                      name="category-type"
                      checked={useCustomCategory}
                      onChange={() => setUseCustomCategory(true)}
                      className="h-4 w-4"
                    />
                    <label htmlFor="custom-category" className="text-sm">Enter custom category</label>
                  </div>
                  {useCustomCategory && (
                    <div className="space-y-1">
                      <Input
                        placeholder="Enter your custom category..."
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        maxLength={50}
                      />
                      <p className="text-xs text-muted-foreground">
                        {customCategory.length}/50 characters
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label>Description</Label>
                <Textarea
                  placeholder={postType === 'helper_available'
                    ? "Describe your skills, experience, and what you can help with..."
                    : "Describe what you need help with, requirements, and any specific details..."
                  }
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <Label>Location</Label>
                <LocationSearch
                  value={location}
                  onChange={setLocation}
                  placeholder="Enter your location..."
                  label=""
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Price Type</Label>
                  <Select value={priceType} onValueChange={setPriceType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {pricingTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {priceType !== 'free' && priceType !== 'voluntary' && (
                  <div>
                    <Label>Price Amount</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={priceAmount}
                      onChange={(e) => setPriceAmount(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreatePost}
                  disabled={isCreating}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isCreating ? "Creating..." : "Create Post"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Posts */}
      <div className="space-y-4">
        {posts.map((post) => {
          const isClosed = isPostClosed(post);
          const colorClasses = isClosed
            ? 'border-l-gray-400 bg-gray-100 opacity-75'
            : post.type === 'helper_available'
              ? 'border-l-green-500 bg-green-50'
              : 'border-l-pink-500 bg-pink-50';
          return (
            <Card key={post.id} className={`border-l-4 ${colorClasses}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      {post.user_avatar && (
                        <AvatarImage src={post.user_avatar} alt={post.user_name} />
                      )}
                      <AvatarFallback>
                        {getInitials(post.user_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{post.user_name}</div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Clock className="h-3 w-3 mr-1" />
                        {new Date(post.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                        {post.location && (
                          <>
                            <MapPin className="h-3 w-3 ml-2 mr-1" />
                            {post.location}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* CLOSED badge for listings with a deal */}
                    {isPostClosed(post) && (
                      <Badge className="bg-gray-500 text-white">
                        CLOSED
                      </Badge>
                    )}

                    {post.unique_id && (
                      <button
                        onClick={() => handleCopyUniqueCode(post.unique_id!)}
                        className="flex items-center space-x-1 px-2 py-1 text-xs bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-all duration-200 cursor-pointer group shadow-sm hover:shadow-md"
                        title={copiedCode === post.unique_id ? "Copied!" : "Click to copy unique code"}
                      >
                        <span className="font-mono text-blue-800">{post.unique_id}</span>
                        {copiedCode === post.unique_id ? (
                          <Check className="h-3 w-3 text-green-600 animate-pulse" />
                        ) : (
                          <Copy className="h-3 w-3 text-blue-500 group-hover:text-blue-700" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm">{post.content}</p>

                  {post.subject && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <User className="h-3 w-3 mr-1" />
                      {post.subject}
                    </div>
                  )}

                  {post.price && (
                    <div className="text-sm font-medium text-green-600">
                      {formatPricing(post.price_type || 'fixed', post.price)}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <button
                        onClick={() => handleLike(post.id)}
                        className={`flex items-center space-x-1 hover:text-red-500 ${post.is_liked ? 'text-red-500' : ''
                          }`}
                      >
                        <Heart className="h-4 w-4" />
                        <span>{post.likes}</span>
                      </button>
                      <button
                        onClick={() => handleComment(post.id)}
                        className="flex items-center space-x-1 hover:text-blue-500"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>{post.comments}</span>
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleShare(post)}
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleBookmark(post)}
                        className={post.is_bookmarked ? 'text-yellow-500' : ''}
                      >
                        <Bookmark className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleNego(post)}
                        disabled={isNegoDisabledForPost(post) || isClosed}
                        className={isClosed
                          ? "bg-gray-400 hover:bg-gray-400 cursor-not-allowed"
                          : "bg-orange-600 hover:bg-orange-700"}
                      >
                        <Gavel className="h-4 w-4 mr-1" />
                        {isClosed ? 'Closed' : 'Nego'}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
} 