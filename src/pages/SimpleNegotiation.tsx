import React, { useState, useEffect } from 'react';
import { SimpleNegotiationCard } from '@/components/SimpleNegotiationCard';
import { useSimpleNegotiation } from '@/hooks/useSimpleNegotiation';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

export default function SimpleNegotiation() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const { submitBid, acceptBid, counterBid, loadBids, bids } = useSimpleNegotiation();
  
  // Get the latest bid for the current post
  const latestBid = bids.length > 0 ? {
    amount: bids[bids.length - 1].amount,
    priceType: bids[bids.length - 1].priceType,
    uniqueCode: bids[bids.length - 1].uniqueCode
  } : undefined;
  
  const [currentPost, setCurrentPost] = useState({
    uniqueCode: 'HECOUSER1ABC123',
    userName: 'atya parker',
    userAvatar: '',
    subject: 'Computer Science',
    description: 'coding session',
    location: 'Malang',
    originalPrice: 100000,
    originalPriceType: 'session',
    timestamp: new Date().toISOString()
  });

  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    loadBids();
  }, []);

  const handleBidSubmit = (bidData: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  }) => {
    const result = submitBid(currentPost, bidData);
    if (result) {
      toast({
        title: "Bid Sent",
        description: "Your bid has been sent to the owner",
      });
    }
  };

  const handleAcceptBid = (bidData: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  }) => {
    const bid = bids.find(b => b.uniqueCode === bidData.uniqueCode);
    if (bid) {
      const result = acceptBid(bid);
      if (result) {
        toast({
          title: "Deal Accepted",
          description: "Payment card has been created",
        });
      }
    }
  };

  const handleCounterBid = (bidData: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  }) => {
    const bid = bids.find(b => b.uniqueCode === bidData.uniqueCode);
    if (bid) {
      const result = counterBid(bid, bidData.amount, bidData.priceType);
      if (result) {
        toast({
          title: "Counter Bid Sent",
          description: "Your counter bid has been sent",
        });
      }
    }
  };

  const toggleOwnerMode = () => {
    setIsOwner(!isOwner);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Simple Negotiation Test</h1>
            <p className="text-muted-foreground">
              Testing the negotiation flow between users
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant={isOwner ? "default" : "outline"}>
              {isOwner ? "Owner Mode" : "Bidder Mode"}
            </Badge>
            <Button onClick={toggleOwnerMode} variant="outline">
              Switch to {isOwner ? "Bidder" : "Owner"}
            </Button>
          </div>
        </div>

        {/* Current User Info */}
        <Card>
          <CardHeader>
            <CardTitle>Current User</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p><strong>ID:</strong> {user?.id || 'Not logged in'}</p>
              <p><strong>Name:</strong> {profile?.full_name || 'Unknown'}</p>
              <p><strong>Mode:</strong> {isOwner ? 'Owner' : 'Bidder'}</p>
            </div>
          </CardContent>
        </Card>

        {/* Negotiation Card */}
        <Card>
          <CardHeader>
            <CardTitle>Negotiation Card</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleNegotiationCard
              originalPost={currentPost}
              currentUser={{
                id: user?.id || '',
                name: profile?.full_name || 'Unknown User'
              }}
              isOwner={isOwner}
              latestBidFromParent={latestBid}
              onBidSubmit={handleBidSubmit}
              onAcceptBid={handleAcceptBid}
              onCounterBid={handleCounterBid}
            />
          </CardContent>
        </Card>

        {/* Bids History */}
        <Card>
          <CardHeader>
            <CardTitle>Bids History</CardTitle>
          </CardHeader>
          <CardContent>
            {bids.length === 0 ? (
              <p className="text-muted-foreground">No bids yet</p>
            ) : (
              <div className="space-y-2">
                {bids.map((bid) => (
                  <div key={bid.id} className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <p className="font-medium">{bid.bidderName}</p>
                      <p className="text-sm text-muted-foreground">
                        Rp {bid.amount.toLocaleString()}/{bid.priceType}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(bid.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <Badge variant={
                      bid.status === 'accepted' ? 'default' : 
                      bid.status === 'rejected' ? 'destructive' : 'outline'
                    }>
                      {bid.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>How to Test</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <p><strong>1. Switch to Bidder Mode:</strong></p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li>Click "Make a Bid" button</li>
                <li>Edit the amount and price type</li>
                <li>Click "Submit Bid"</li>
                <li>Bid will be stored and shown in history</li>
              </ul>
              
              <p className="mt-4"><strong>2. Switch to Owner Mode:</strong></p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li>You'll see the bid in the card</li>
                <li>Click "Accept Bid" to accept</li>
                <li>Or click "Counter Bid" to make a counter offer</li>
                <li>Payment card will be created after acceptance</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 