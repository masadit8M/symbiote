import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ChatList from '@/components/ChatList';
import PrivateChat from '@/components/PrivateChat';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin, User, Gavel, Handshake } from 'lucide-react';
// formatPricing function (copied from PrivateChat)
const formatPricing = (type: string, amount: number | null) => {
  if (!amount) return 'Price not specified';
  
  const formattedAmount = new Intl.NumberFormat('id-ID').format(amount);
  
  switch (type) {
    case 'hourly':
      return `Rp ${formattedAmount},-/hour`;
    case 'daily':
      return `Rp ${formattedAmount},-/day`;
    case 'weekly':
      return `Rp ${formattedAmount},-/week`;
    case 'monthly':
      return `Rp ${formattedAmount},-/month`;
    case 'per_session':
      return `Rp ${formattedAmount},-/session`;
    case 'per_event':
      return `Rp ${formattedAmount},-/event`;
    case 'per_activity':
      return `Rp ${formattedAmount},-/activity`;
    case 'fixed':
      return `Rp ${formattedAmount},-`;
    default:
      return `Rp ${formattedAmount},-`;
  }
};

const Messages = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);
  const [uniqueCode, setUniqueCode] = useState<string | null>(null);
  const [viewAllBids, setViewAllBids] = useState(false);
  const [allBids, setAllBids] = useState<any[]>([]);

  useEffect(() => {
    const partner = searchParams.get('partner');
    const code = searchParams.get('code');
    const view = searchParams.get('view');
    
    if (partner) {
      setSelectedPartner(partner);
      setViewAllBids(false);
    }
    
    if (code) {
      setUniqueCode(code);
    }

    if (view === 'all-bids') {
      setViewAllBids(true);
      setSelectedPartner(null);
      // Get all bids from localStorage
      const storedBids = JSON.parse(localStorage.getItem('allBidNotifications') || '[]');
      setAllBids(storedBids);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-background flex">
      <ChatList selectedPartner={selectedPartner} onSelect={setSelectedPartner} />
      <div className="flex-1 flex flex-col">
        {viewAllBids ? (
          <div className="flex-1 p-6 bg-gray-50">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">All Bid Notifications</h1>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/messages')}
                >
                  Back to Messages
                </Button>
              </div>
              
              {allBids.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No bid notifications found.</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {allBids.map((bid, index) => (
                    <Card key={bid.id || index} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="space-y-4">
                                                     {/* Bid Header */}
                           <div className="flex items-center justify-between">
                             <div className="flex items-center space-x-3">
                               <Avatar className="h-10 w-10">
                                 <AvatarFallback>
                                   {bid.bid_data?.fromUser?.charAt(0)?.toUpperCase() || 'U'}
                                 </AvatarFallback>
                               </Avatar>
                               <div>
                                 <div className="font-semibold">{bid.bid_data?.fromUser || 'Unknown Bidder'}</div>
                                 <div className="text-sm text-muted-foreground">
                                   {new Date(bid.created_at).toLocaleDateString('en-US', {
                                     day: 'numeric',
                                     month: 'short',
                                     hour: '2-digit',
                                     minute: '2-digit',
                                     hour12: false
                                   })}
                                 </div>
                               </div>
                             </div>
                             <Badge variant="secondary" className="bg-green-100 text-green-800">
                               New Bid
                             </Badge>
                           </div>

                          {/* Bid Content */}
                          <div className="bg-white p-4 rounded-lg border">
                            <div className="space-y-3">
                              {/* Post Details */}
                              <div className="flex items-center space-x-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback>AP</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <div className="font-semibold text-sm">atya parker</div>
                                  <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                                    <div className="flex items-center">
                                      <Clock className="h-3 w-3 mr-1" />
                                      Jul 27, 13:31
                                    </div>
                                    <div className="flex items-center">
                                      <MapPin className="h-3 w-3 mr-1" />
                                      Malang
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Service Details */}
                              <div className="space-y-2">
                                <div className="text-lg font-bold">
                                  {bid.bid_data?.subject || 'Economics'}
                                </div>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <User className="h-4 w-4 mr-2" />
                                  {bid.bid_data?.subject || 'Economics'}
                                </div>
                                <div className="text-green-600 font-medium">
                                  {formatPricing(bid.bid_data?.priceType, bid.bid_data?.amount)}
                                </div>
                                {bid.bid_data?.originalPrice && (
                                  <div className="text-xs text-muted-foreground line-through">
                                    Original: {formatPricing(bid.bid_data?.originalPriceType || bid.bid_data?.priceType, bid.bid_data?.originalPrice)}
                                  </div>
                                )}
                              </div>

                              {/* Description */}
                              <div className="bg-gray-50 p-3 rounded-md border">
                                <p className="text-sm">{bid.bid_data?.description || 'ekonomi pancasila'}</p>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex space-x-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex-1"
                                  onClick={() => navigate(`/messages?partner=${bid.sender_id}&bid=${bid.id}`)}
                                >
                                  <Gavel className="h-4 w-4 mr-1" />
                                  View & Respond
                                </Button>
                                <Button
                                  size="sm"
                                  className="flex-1 bg-green-600 hover:bg-green-700"
                                  onClick={() => navigate(`/messages?partner=${bid.sender_id}&bid=${bid.id}`)}
                                >
                                  <Handshake className="h-4 w-4 mr-1" />
                                  Accept Bid
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : selectedPartner ? (
          <PrivateChat partnerId={selectedPartner} initialUniqueCode={uniqueCode} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-muted-foreground mb-2">Welcome to Chat</h2>
              <p className="text-muted-foreground">Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;