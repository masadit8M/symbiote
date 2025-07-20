import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, User, HandHeart, Users, Clock, MessageCircle, Bookmark, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface BookmarkedUser {
  id: string;
  user_id: string;
  post_id: string;
  bookmarked_user_id: string;
  bookmarked_user_name: string;
  bookmarked_user_avatar?: string;
  subject?: string;
  location?: string;
  price?: number;
  price_type?: string;
  bookmarked_at: string;
  type: 'helper' | 'requester';
  bio?: string;
  major?: string;
}

export default function BookmarkList() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [bookmarkedHelpers, setBookmarkedHelpers] = useState<BookmarkedUser[]>([]);
  const [bookmarkedRequesters, setBookmarkedRequesters] = useState<BookmarkedUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchBookmarks();
    }
  }, [user]);

  // Listen for storage changes and custom bookmark events to refresh bookmarks
  useEffect(() => {
    const handleStorageChange = () => {
      if (user) {
        fetchBookmarks();
      }
    };

    const handleBookmarksUpdated = () => {
      if (user) {
        fetchBookmarks();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('bookmarksUpdated', handleBookmarksUpdated);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('bookmarksUpdated', handleBookmarksUpdated);
    };
  }, [user]);

  const fetchBookmarks = async () => {
    try {
      setLoading(true);
      
      // Get bookmarks from localStorage
      const bookmarks = JSON.parse(localStorage.getItem('user_bookmarks') || '[]');
      console.log('All bookmarks from localStorage:', bookmarks);
      
      const userBookmarks = bookmarks.filter((bookmark: any) => bookmark.user_id === user?.id);
      console.log('User bookmarks:', userBookmarks);
      
      const helpers = userBookmarks.filter((bookmark: any) => bookmark.type === 'helper');
      const requesters = userBookmarks.filter((bookmark: any) => bookmark.type === 'requester');
      
      console.log('Helper bookmarks:', helpers);
      console.log('Requester bookmarks:', requesters);
      
      setBookmarkedHelpers(helpers);
      setBookmarkedRequesters(requesters);

    } catch (error) {
      console.error('Error fetching bookmarks:', error);
      // Fallback to demo data if there's an error
      setBookmarkedHelpers(getDemoHelpers());
      setBookmarkedRequesters(getDemoRequesters());
    } finally {
      setLoading(false);
    }
  };

  const getDemoHelpers = (): BookmarkedUser[] => [
    {
      id: 'demo-helper-1',
      user_id: 'demo-user-1',
      post_id: 'demo-post-1',
      bookmarked_user_id: 'demo-user-1',
      bookmarked_user_name: 'Sarah Chen',
      bookmarked_user_avatar: '',
      subject: 'Mathematics',
      location: 'Jakarta, Indonesia',
      price: 25,
      price_type: 'hourly',
      bookmarked_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
      type: 'helper',
      bio: 'Expert in calculus and linear algebra',
      major: 'Mathematics'
    },
    {
      id: 'demo-helper-2',
      user_id: 'demo-user-2',
      post_id: 'demo-post-2',
      bookmarked_user_id: 'demo-user-2',
      bookmarked_user_name: 'Alex Rodriguez',
      bookmarked_user_avatar: '',
      subject: 'Chemistry',
      location: 'Bandung, Indonesia',
      price: 30,
      price_type: 'hourly',
      bookmarked_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5 hours ago
      type: 'helper',
      bio: 'Specialist in organic chemistry',
      major: 'Chemistry'
    }
  ];

  const getDemoRequesters = (): BookmarkedUser[] => [
    {
      id: 'demo-requester-1',
      user_id: 'demo-user-3',
      post_id: 'demo-post-3',
      bookmarked_user_id: 'demo-user-3',
      bookmarked_user_name: 'Maya Patel',
      bookmarked_user_avatar: '',
      subject: 'JavaScript/React',
      location: 'Surabaya, Indonesia',
      price: 20,
      price_type: 'hourly',
      bookmarked_at: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(), // 1 hour ago
      type: 'requester',
      bio: 'Need help with React project',
      major: 'Computer Science'
    },
    {
      id: 'demo-requester-2',
      user_id: 'demo-user-4',
      post_id: 'demo-post-4',
      bookmarked_user_id: 'demo-user-4',
      bookmarked_user_name: 'David Kim',
      bookmarked_user_avatar: '',
      subject: 'Physics',
      location: 'Yogyakarta, Indonesia',
      price: 18,
      price_type: 'hourly',
      bookmarked_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3 hours ago
      type: 'requester',
      bio: 'Struggling with mechanics',
      major: 'Physics'
    }
  ];

  const handleRemoveBookmark = async (bookmarkId: string, type: 'helper' | 'requester') => {
    try {
      // Remove from localStorage
      const bookmarks = JSON.parse(localStorage.getItem('user_bookmarks') || '[]');
      const updatedBookmarks = bookmarks.filter((bookmark: any) => bookmark.id !== bookmarkId);
      localStorage.setItem('user_bookmarks', JSON.stringify(updatedBookmarks));
      
      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent('bookmarksUpdated'));

      // Update local state
      if (type === 'helper') {
        setBookmarkedHelpers(prev => prev.filter(bookmark => bookmark.id !== bookmarkId));
      } else {
        setBookmarkedRequesters(prev => prev.filter(bookmark => bookmark.id !== bookmarkId));
      }

      toast({
        title: "Bookmark Dihapus",
        description: "Pengguna dihapus dari bookmark Anda",
      });
    } catch (error) {
      console.error('Error removing bookmark:', error);
      toast({
        title: "Error",
        description: "Gagal menghapus bookmark",
        variant: "destructive",
      });
    }
  };

  const handleContact = (bookmarkedUser: BookmarkedUser) => {
    if (bookmarkedUser.type === 'helper') {
      navigate(`/create-session?helper=${bookmarkedUser.bookmarked_user_id}&subject=${bookmarkedUser.subject}`);
    } else {
      navigate(`/messages?partner=${bookmarkedUser.bookmarked_user_id}`);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const bookmarkDate = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - bookmarkDate.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const formatPricing = (pricingType?: string, pricingAmount?: number) => {
    if (pricingType === "free") return "Free";
    if (pricingType === "voluntary") return "Voluntary Contributions";
    if (!pricingAmount) return "Contact for pricing";
    
    const pricingTypeSuffix: Record<string, string> = {
      hourly: '/jam',
      daily: '/hari',
      weekly: '/minggu',
      monthly: '/bulan',
      per_event: '/event',
      per_session: '/sesi',
      per_activity: '/aktivitas',
      fixed: '',
    };
    
    const suffix = pricingTypeSuffix[pricingType || ''] || '';
    return `Rp ${pricingAmount.toLocaleString('id-ID')}${suffix}`;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-32"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-32"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {/* Bookmarked Helpers */}
      <Card className="bg-green-50 border-green-200 hover:shadow-lg transition-shadow">
        <CardHeader>
          <CardTitle className="flex items-center text-green-800">
            <HandHeart className="h-5 w-5 mr-2" />
            Bookmarked Helpers
            <Badge variant="secondary" className="ml-2 bg-green-100 text-green-800">
              {bookmarkedHelpers.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {bookmarkedHelpers.length === 0 ? (
            <div className="text-center py-4">
              <Bookmark className="h-8 w-8 text-green-400 mx-auto mb-2" />
              <p className="text-sm text-green-600">No bookmarked helpers yet</p>
              <p className="text-xs text-green-500">Bookmark helpers from the timeline to see them here</p>
            </div>
          ) : (
            bookmarkedHelpers.map((helper) => (
              <div key={helper.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-green-200">
                                  <div className="flex items-center space-x-3 flex-1">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={helper.bookmarked_user_avatar} />
                      <AvatarFallback className="text-xs">
                        {helper.bookmarked_user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="font-medium text-sm text-green-800 truncate">{helper.bookmarked_user_name}</p>
                        <Badge variant="outline" className="text-xs bg-green-100 text-green-700">
                          {helper.major}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-2 text-xs text-green-600">
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(helper.bookmarked_at)}</span>
                        {helper.price && (
                          <>
                            <span>•</span>
                            <span className="font-medium">{formatPricing(helper.price_type, helper.price)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                <div className="flex items-center space-x-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleContact(helper)}
                    className="text-green-600 border-green-300 hover:bg-green-50"
                  >
                    <MessageCircle className="h-3 w-3 mr-1" />
                    Contact
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveBookmark(helper.id, 'helper')}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Bookmarked Requesters */}
      <Card className="bg-orange-50 border-orange-200 hover:shadow-lg transition-shadow">
        <CardHeader>
          <CardTitle className="flex items-center text-orange-800">
            <Users className="h-5 w-5 mr-2" />
            Bookmarked Requesters
            <Badge variant="secondary" className="ml-2 bg-orange-100 text-orange-800">
              {bookmarkedRequesters.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {bookmarkedRequesters.length === 0 ? (
            <div className="text-center py-4">
              <Bookmark className="h-8 w-8 text-orange-400 mx-auto mb-2" />
              <p className="text-sm text-orange-600">No bookmarked requesters yet</p>
              <p className="text-xs text-orange-500">Bookmark requesters from the timeline to see them here</p>
            </div>
          ) : (
            bookmarkedRequesters.map((requester) => (
              <div key={requester.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-orange-200">
                                  <div className="flex items-center space-x-3 flex-1">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={requester.bookmarked_user_avatar} />
                      <AvatarFallback className="text-xs">
                        {requester.bookmarked_user_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="font-medium text-sm text-orange-800 truncate">{requester.bookmarked_user_name}</p>
                        <Badge variant="outline" className="text-xs bg-orange-100 text-orange-700">
                          {requester.major}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-2 text-xs text-orange-600">
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(requester.bookmarked_at)}</span>
                        {requester.price && (
                          <>
                            <span>•</span>
                            <span className="font-medium">{formatPricing(requester.price_type, requester.price)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                <div className="flex items-center space-x-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleContact(requester)}
                    className="text-orange-600 border-orange-300 hover:bg-orange-50"
                  >
                    <MessageCircle className="h-3 w-3 mr-1" />
                    Contact
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveBookmark(requester.id, 'requester')}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
} 