import { Mail, Check, ChevronDown, Inbox, Users, BookOpen, HandHeart, Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const MessageNotification = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [bidNotifications, setBidNotifications] = useState<any[]>([]);
  const [unreadBidCount, setUnreadBidCount] = useState(0);

  // Fetch bid notifications from localStorage
  useEffect(() => {
    const fetchBidNotifications = () => {
      if (!user) return;

      try {
        // Get all bid messages from localStorage
        const allBids = JSON.parse(localStorage.getItem('bidMessages') || '[]');
        
        // Filter bids that are for the current user (they are the receiver)
        const bidsForCurrentUser = allBids.filter((bid: any) => bid.receiver_id === user.id);
        
        // Count unread bids (bids without read_at timestamp)
        const unreadBids = bidsForCurrentUser.filter((bid: any) => !bid.read_at);
        setUnreadBidCount(unreadBids.length);
        
        // Convert to notification format
        const bidNotifications = bidsForCurrentUser.map((bid: any) => ({
          id: bid.id,
          content: bid.content,
          sender_id: bid.sender_id,
          receiver_id: bid.receiver_id,
          created_at: bid.created_at,
          bid_data: bid.bidData,
          read_at: bid.read_at,
          sender_profile: {
            user_id: bid.sender_id,
            full_name: bid.sender_profile?.full_name || 'Unknown User',
            avatar_url: bid.sender_profile?.avatar_url || null
          }
        }));
        
        setBidNotifications(bidNotifications);
      } catch (error) {
        console.error('Error fetching bid notifications:', error);
      }
    };

    fetchBidNotifications();

    const onAdded = () => fetchBidNotifications();
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'bidMessages') fetchBidNotifications();
    };
    window.addEventListener('bidNotificationAdded', onAdded as EventListener);
    window.addEventListener('storage', onStorage);
    // Set up interval to check for new bids
    const interval = setInterval(fetchBidNotifications, 2000);

    return () => {
      window.removeEventListener('bidNotificationAdded', onAdded as EventListener);
      window.removeEventListener('storage', onStorage);
      clearInterval(interval);
    };
  }, [user]);

  // Mark bid as read
  const markBidAsRead = (bidId: string) => {
    const allBids = JSON.parse(localStorage.getItem('bidMessages') || '[]');
    const updatedBids = allBids.map((bid: any) => 
      bid.id === bidId ? { ...bid, read_at: new Date().toISOString() } : bid
    );
    localStorage.setItem('bidMessages', JSON.stringify(updatedBids));
    
    // Refresh notifications
    const bidsForCurrentUser = updatedBids.filter((bid: any) => bid.receiver_id === user.id);
    const unreadBids = bidsForCurrentUser.filter((bid: any) => !bid.read_at);
    setUnreadBidCount(unreadBids.length);
    setBidNotifications(bidsForCurrentUser.map((bid: any) => ({
      id: bid.id,
      content: bid.content,
      sender_id: bid.sender_id,
      receiver_id: bid.receiver_id,
      created_at: bid.created_at,
      bid_data: bid.bidData,
      read_at: bid.read_at,
      sender_profile: {
        user_id: bid.sender_id,
        full_name: bid.sender_profile?.full_name || 'Unknown User',
        avatar_url: bid.sender_profile?.avatar_url || null
      }
    })));
  };

  // Mark all bids as read
  const markAllBidsAsRead = () => {
    const allBids = JSON.parse(localStorage.getItem('bidMessages') || '[]');
    const updatedBids = allBids.map((bid: any) => 
      bid.receiver_id === user.id ? { ...bid, read_at: new Date().toISOString() } : bid
    );
    localStorage.setItem('bidMessages', JSON.stringify(updatedBids));
    setUnreadBidCount(0);
    
    toast({
      title: "All bids marked as read",
      description: "All bid notifications have been cleared",
    });
  };

  // Navigate to negotiation page for a specific bid
  const handleBidClick = (bid: any) => {
    console.log('🔍 Debug: handleBidClick called with bid:', bid);
    markBidAsRead(bid.id);
    
    // Extract the unique code from the bid content or bid data
    let uniqueCode = null;
    
    // Try to get unique code from bid data first
    if (bid.bid_data?.uniqueCode) {
      uniqueCode = bid.bid_data.uniqueCode;
      console.log('🔍 Debug: Found uniqueCode in bid_data:', uniqueCode);
    } else if (bid.bid_data?.postUniqueCode) {
      uniqueCode = bid.bid_data.postUniqueCode;
      console.log('🔍 Debug: Found postUniqueCode in bid_data:', uniqueCode);
    } else {
      // Extract from the bid content if it contains a code
      const content = bid.content || '';
      console.log('🔍 Debug: Extracting from content:', content);
      const codeMatch = content.match(/Code:\s*([A-Z0-9]+)/);
      if (codeMatch) {
        uniqueCode = codeMatch[1];
        console.log('🔍 Debug: Extracted uniqueCode from content:', uniqueCode);
      }
    }
    
    if (uniqueCode) {
      console.log('🔍 Debug: Navigating to negotiation with code:', uniqueCode);
      const targetUrl = `/negotiation?code=${uniqueCode}`;
      console.log('🔍 Debug: Target URL:', targetUrl);
      
      // Use window.location.href to ensure immediate navigation
      window.location.href = targetUrl;
    } else {
      console.error('🔍 Debug: Could not extract unique code from bid:', bid);
      toast({
        title: "Error",
        description: "Could not find the post code for this bid",
        variant: "destructive"
      });
    }
  };

  // Add demo bid notification for testing
  const addDemoBidNotification = () => {
    if (!user) return;
    
    const demoBid = {
      id: Date.now().toString(),
      content: '[BID] Rp 150.000,-/hour for Chemistry - Code: DEMO123',
      sender_id: 'demo-bidder-id',
      receiver_id: user.id,
      created_at: new Date().toISOString(),
      read_at: null,
      bidData: {
        amount: 150000,
        priceType: 'hourly',
        subject: 'Chemistry',
        description: 'Chemistry tutoring needed',
        location: 'Malang',
        fromUser: 'Demo Bidder',
        fromUserId: 'demo-bidder-id',
        originalPrice: 200000,
        originalPriceType: 'hourly',
        uniqueCode: 'DEMO123'
      },
      sender_profile: {
        user_id: 'demo-bidder-id',
        full_name: 'Demo Bidder',
        avatar_url: null
      }
    };
    
    const existingBids = JSON.parse(localStorage.getItem('bidMessages') || '[]');
    existingBids.push(demoBid);
    localStorage.setItem('bidMessages', JSON.stringify(existingBids));
    
    toast({
      title: "Demo bid added",
      description: "A demo bid notification has been created",
    });
  };

  // Clear all bid notifications
  const clearAllBids = () => {
    localStorage.setItem('bidMessages', JSON.stringify([]));
    setBidNotifications([]);
    setUnreadBidCount(0);
    
    toast({
      title: "All bids cleared",
      description: "All bid notifications have been removed",
    });
  };

  return (
    <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-5 w-5" />
          {unreadBidCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {unreadBidCount > 9 ? '9+' : unreadBidCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Bid Notifications</h3>
            {unreadBidCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={markAllBidsAsRead}
                className="text-xs"
              >
                <Check className="h-3 w-3 mr-1" />
                Mark All Read
              </Button>
            )}
          </div>
          
          {bidNotifications.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No bid notifications</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {bidNotifications.map((bid) => (
                <div 
                  key={bid.id} 
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    bid.read_at ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'
                  }`}
                  onClick={() => handleBidClick(bid)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <div className={`w-2 h-2 rounded-full ${
                          bid.read_at ? 'bg-gray-400' : 'bg-green-500'
                        }`} />
                        <span className="font-medium text-sm">
                          {bid.sender_profile.full_name}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{bid.content}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(bid.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <DropdownMenuSeparator className="my-2" />
          
          <div className="space-y-1">
            <DropdownMenuItem onClick={addDemoBidNotification}>
              <BookOpen className="h-4 w-4 mr-2" />
              Add Demo Bid
            </DropdownMenuItem>
            <DropdownMenuItem onClick={clearAllBids}>
              <Check className="h-4 w-4 mr-2" />
              Clear All Bids
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              console.log('🔍 Debug: Testing direct navigation to negotiation');
              window.location.href = '/negotiation?code=TEST123';
            }}>
              <BookOpen className="h-4 w-4 mr-2" />
              Test Navigation
            </DropdownMenuItem>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default MessageNotification;