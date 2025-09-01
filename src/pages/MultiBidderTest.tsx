import React, { useState, useEffect } from 'react';
import { MultiBidderNegotiationCard } from '@/components/MultiBidderNegotiationCard';
import { useMultiBidderNegotiation } from '@/hooks/useMultiBidderNegotiation';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

// Mock data for unlimited bidders
const MOCK_BIDDERS = [
  { id: 'owner-user-id', name: 'Sarah Johnson', role: 'Owner' },
  { id: 'bidder-1-id', name: 'Alex Chen', role: 'Bidder' },
  { id: 'bidder-2-id', name: 'Maria Garcia', role: 'Bidder' },
  { id: 'bidder-3-id', name: 'David Kim', role: 'Bidder' },
  { id: 'bidder-4-id', name: 'Emma Wilson', role: 'Bidder' },
  { id: 'bidder-5-id', name: 'James Brown', role: 'Bidder' },
  { id: 'bidder-6-id', name: 'Lisa Anderson', role: 'Bidder' },
  { id: 'bidder-7-id', name: 'Michael Lee', role: 'Bidder' },
  { id: 'bidder-8-id', name: 'Sophie Taylor', role: 'Bidder' },
  { id: 'bidder-9-id', name: 'Robert Martinez', role: 'Bidder' },
  { id: 'bidder-10-id', name: 'Jennifer White', role: 'Bidder' },
];

export default function MultiBidderTest() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const {
    negotiations,
    getNegotiation,
    createNegotiation,
    submitBid,
    acceptBid,
    counterBid,
    acceptCounterOffer,
    getNegotiationStats,
    loadNegotiations
  } = useMultiBidderNegotiation();

  const [currentRole, setCurrentRole] = useState<string>('owner-user-id');
  const [testPostUniqueCode] = useState('TESTPOST123');
  const [showAddBidder, setShowAddBidder] = useState(false);
  const [newBidderName, setNewBidderName] = useState('');

  useEffect(() => {
    loadNegotiations();
    setupTestData();
  }, []);

  const setupTestData = () => {
    // Create test negotiation if it doesn't exist
    if (!getNegotiation(testPostUniqueCode)) {
      createNegotiation({
        postId: 'test-post-1',
        postUniqueCode: testPostUniqueCode,
        subject: 'Advanced React Development',
        description: 'Need help with complex React patterns and state management',
        location: 'Jakarta, Indonesia',
        originalPrice: 150000,
        originalPriceType: 'hourly',
        ownerId: 'owner-user-id',
        ownerName: 'Sarah Johnson'
      });
    }
  };

  const getCurrentUserId = () => {
    return currentRole;
  };

  const getCurrentUserName = () => {
    const bidder = MOCK_BIDDERS.find(b => b.id === currentRole);
    return bidder?.name || 'Unknown User';
  };

  const getCurrentUserRole = () => {
    const bidder = MOCK_BIDDERS.find(b => b.id === currentRole);
    return bidder?.role || 'Unknown';
  };

  const isOwner = currentRole === 'owner-user-id';

  const handleBidSubmit = (bidData: {
    amount: number;
    priceType: string;
    message?: string;
  }) => {
    const result = submitBid(testPostUniqueCode, bidData);
    if (result) {
      toast({
        title: "Bid Submitted",
        description: `Your bid of Rp ${bidData.amount.toLocaleString()} has been submitted`,
      });
    }
  };

  const handleAcceptBid = (bidId: string) => {
    const result = acceptBid(testPostUniqueCode, bidId);
    if (result) {
      toast({
        title: "Deal Made!",
        description: "You have accepted a bid. Payment can now proceed.",
      });
    }
  };

  const handleCounterBid = (bidId: string, counterData: {
    amount: number;
    priceType: string;
    message?: string;
  }) => {
    const result = counterBid(testPostUniqueCode, bidId, counterData);
    if (result) {
      toast({
        title: "Counter Offer Sent",
        description: "Your counter offer has been sent to the bidder",
      });
    }
  };

  const handleAcceptCounterOffer = (bidId: string) => {
    const result = acceptCounterOffer(testPostUniqueCode, bidId);
    if (result) {
      toast({
        title: "Counter Offer Accepted!",
        description: "Deal is made! Payment can now proceed.",
      });
    }
  };

  const addNewBidder = () => {
    if (!newBidderName.trim()) return;
    
    const newBidderId = `bidder-${Date.now()}-id`;
    const newBidder = {
      id: newBidderId,
      name: newBidderName,
      role: 'Bidder'
    };
    
    MOCK_BIDDERS.push(newBidder);
    setNewBidderName('');
    setShowAddBidder(false);
    
    toast({
      title: "New Bidder Added",
      description: `${newBidderName} has been added to the test`,
    });
  };

  const currentNegotiation = getNegotiation(testPostUniqueCode);
  const stats = getNegotiationStats(testPostUniqueCode);

  if (!currentNegotiation) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Loading Test Data...</h1>
          <p className="text-muted-foreground">Setting up negotiation test...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Unlimited Bidders Test</h1>
            <p className="text-muted-foreground">
              Test negotiation with unlimited bidders competing for the same post
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant={isOwner ? "default" : "outline"}>
              {getCurrentUserRole()}
            </Badge>
            <div className="text-sm">
              <p><strong>Current User:</strong> {getCurrentUserName()}</p>
              <p><strong>User ID:</strong> {getCurrentUserId()}</p>
            </div>
          </div>
        </div>

        {/* Flexible Role Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Switch Roles ({MOCK_BIDDERS.length} Total Users)</span>
              <Button 
                onClick={() => setShowAddBidder(!showAddBidder)}
                variant="outline"
                size="sm"
              >
                {showAddBidder ? 'Cancel' : 'Add New Bidder'}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Add New Bidder Form */}
              {showAddBidder && (
                <div className="flex space-x-2 p-4 border rounded-lg bg-muted/50">
                  <input
                    type="text"
                    value={newBidderName}
                    onChange={(e) => setNewBidderName(e.target.value)}
                    placeholder="Enter new bidder name"
                    className="flex-1 px-3 py-2 border rounded-md"
                  />
                  <Button onClick={addNewBidder} size="sm">
                    Add
                  </Button>
                </div>
              )}

              {/* Role Selector */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Select Role:</label>
                <Select value={currentRole} onValueChange={setCurrentRole}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_BIDDERS.map((bidder) => (
                      <SelectItem key={bidder.id} value={bidder.id}>
                        <div className="flex items-center space-x-2">
                          <span>{bidder.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {bidder.role}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Current Role Info */}
              <div className="p-4 border rounded-lg bg-muted/30">
                <h3 className="font-semibold mb-2">Current Role: {getCurrentUserName()}</h3>
                <div className="space-y-1 text-sm">
                  {isOwner ? (
                    <>
                      <p><strong>Role:</strong> Post Owner</p>
                      <p><strong>Actions:</strong> Can accept bids, make counter offers</p>
                      <p><strong>Goal:</strong> Choose the best bidder from {MOCK_BIDDERS.length - 1} potential bidders</p>
                    </>
                  ) : (
                    <>
                      <p><strong>Role:</strong> Bidder</p>
                      <p><strong>Actions:</strong> Can submit bids, accept counter offers</p>
                      <p><strong>Goal:</strong> Win the negotiation against {MOCK_BIDDERS.length - 2} other bidders</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Negotiation Stats */}
        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>Negotiation Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold">{stats.totalBids}</p>
                  <p className="text-sm text-muted-foreground">Total Bids</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{stats.pendingBids}</p>
                  <p className="text-sm text-muted-foreground">Pending</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-blue-600">{stats.counteredBids}</p>
                  <p className="text-sm text-muted-foreground">Countered</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{stats.acceptedBids}</p>
                  <p className="text-sm text-muted-foreground">Accepted</p>
                </div>
              </div>
              
              {/* Competition Level */}
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-800">
                  Competition Level: {MOCK_BIDDERS.length - 1} Potential Bidders
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {stats.pendingBids} active bids • {stats.totalBids - stats.pendingBids} completed
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Negotiation Card */}
        <Card>
          <CardHeader>
            <CardTitle>Negotiation Interface</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiBidderNegotiationCard
              negotiation={currentNegotiation}
              currentUserId={getCurrentUserId()}
              isOwner={isOwner}
              onBidSubmit={handleBidSubmit}
              onAcceptBid={handleAcceptBid}
              onCounterBid={handleCounterBid}
              onAcceptCounterOffer={handleAcceptCounterOffer}
            />
          </CardContent>
        </Card>

        {/* Test Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>How to Test Unlimited Bidders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">1. Add More Bidders:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Click "Add New Bidder" to add unlimited bidders</li>
                  <li>Each new bidder gets a unique ID</li>
                  <li>System scales automatically - no tab limits</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">2. Test Multiple Bidders:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Switch between different bidders using dropdown</li>
                  <li>Each bidder can submit one pending bid</li>
                  <li>Owner sees all bids in a scrollable list</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">3. Scalability Features:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Dropdown handles unlimited users (no tab limits)</li>
                  <li>Bid list scrolls vertically for many bidders</li>
                  <li>Statistics update automatically</li>
                  <li>Real-time competition tracking</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">4. Competition Benefits:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>More bidders = better prices for owner</li>
                  <li>Bidders compete on price and quality</li>
                  <li>Owner can choose from many options</li>
                  <li>Fair competition for all participants</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 