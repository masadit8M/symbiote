import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useToast } from '@/hooks/use-toast';
import { useMultiBidderNegotiation } from '@/hooks/useMultiBidderNegotiation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ArrowLeft, Gavel, Users, Clock, MapPin, DollarSign, CheckCircle, XCircle, MessageCircle } from 'lucide-react';
import { formatRupiah } from '@/lib/utils';

export default function NegotiationPage() {
  console.log('🔍 Debug: NegotiationPage component loaded');
  console.log('🔍 Debug: Current URL:', window.location.href);
  console.log('🔍 Debug: Search params:', window.location.search);

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const {
    submitBid,
    acceptBid,
    counterBid,
    acceptCounterOffer,
    getNegotiation,
    createNegotiation,
    getBidsForPost,
    getUserBid,
    canUserBid,
    MAX_BID_ATTEMPTS,
    getUserBidAttempts
  } = useMultiBidderNegotiation();

  const [postData, setPostData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [bidAmount, setBidAmount] = useState('');
  const [bidPriceType, setBidPriceType] = useState('hourly');
  const [bidMessage, setBidMessage] = useState('');
  const [submittingBid, setSubmittingBid] = useState(false);
  const [bidAttempts, setBidAttempts] = useState(0);
  const [counterOpen, setCounterOpen] = useState(false);
  const [counterAmount, setCounterAmount] = useState<string>('');
  const [counterPriceType, setCounterPriceType] = useState<string>('hourly');
  const [counterMessage, setCounterMessage] = useState<string>('');
  const [bidIdForCounter, setBidIdForCounter] = useState<string | null>(null);

  // Get parameters from URL
  const postUniqueCode = searchParams.get('code');

  // Ensure a negotiation record exists for this post/code
  const ensureNegotiationExists = (post: any) => {
    if (!post?.unique_id) return;
    const existing = getNegotiation(post.unique_id);
    if (existing) return;
    createNegotiation({
      postId: String(post.id || post.unique_id),
      postUniqueCode: post.unique_id,
      subject: post.subject || 'Unknown Subject',
      description: post.content || '',
      location: post.location || 'Unknown',
      originalPrice: typeof post.price === 'number' ? post.price : 0,
      originalPriceType: post.price_type || 'fixed',
      ownerId: post.user_id || '',
      ownerName: post.user_name || 'Unknown User',
      // Pass source for fee calculation: 'assignment_mentoring' = 2.5%, 'helper_requester' = 5%
      source: post.source || 'helper_requester',
    });
  };

  useEffect(() => {
    console.log('🔍 Debug: NegotiationPage useEffect triggered');
    console.log('🔍 Debug: postUniqueCode:', postUniqueCode);
    fetchPostData();
  }, [postUniqueCode]);

  // Keep attempts in sync from the hook
  useEffect(() => {
    if (!postUniqueCode) return;
    const attempts = getUserBidAttempts(postUniqueCode);
    setBidAttempts(attempts);
  }, [postUniqueCode, getUserBidAttempts]);

  const fetchPostData = async () => {
    console.log('🔍 Debug: Fetching post data with:', { postUniqueCode });

    if (!postUniqueCode) {
      console.log('🔍 Debug: No unique code provided');
      toast({
        title: "Error",
        description: "No post code provided",
        variant: "destructive"
      });
      navigate('/dashboard');
      return;
    }

    // Get post data from localStorage
    const storedPost = JSON.parse(localStorage.getItem('currentNegotiationPost') || 'null');

    if (storedPost && storedPost.unique_id === postUniqueCode) {
      console.log('🔍 Debug: Found stored post data:', storedPost);
      setPostData(storedPost);
      setIsOwner(storedPost.user_id === user?.id);
      // Ensure negotiation record exists based on stored post
      ensureNegotiationExists(storedPost);
      setLoading(false);

      toast({
        title: "Post Details Loaded",
        description: `Loaded details for ${storedPost.subject}`,
      });
    } else {
      console.log('🔍 Debug: No stored post data found, creating mock data');
      // Create mock data for testing
      const mockPostData = {
        id: postUniqueCode,
        unique_id: postUniqueCode,
        user_id: 'test-user-id',
        user_name: 'Test User',
        content: 'This is a test post for negotiation',
        subject: 'Test Subject',
        location: 'Test Location',
        price: 100000,
        price_type: 'hourly',
        created_at: new Date().toISOString(),
        type: 'helper_available'
      };

      setPostData(mockPostData);
      setIsOwner(mockPostData.user_id === user?.id);
      // Ensure negotiation record exists for mock data as well
      ensureNegotiationExists(mockPostData);
      setLoading(false);

      toast({
        title: "Test Post Loaded",
        description: "Loaded test post data for demonstration",
      });
    }
  };

  const handleBackToTimeline = () => {
    navigate('/dashboard');
  };

  const handleSubmitBid = async () => {
    if (!user || !postData) return;

    if (bidAttempts >= MAX_BID_ATTEMPTS) {
      toast({
        title: "Maximum Bids Reached",
        description: `You have reached the maximum of ${MAX_BID_ATTEMPTS} bid attempts for this post.`,
        variant: "destructive"
      });
      return;
    }

    if (!bidAmount || parseFloat(bidAmount) <= 0) {
      toast({
        title: "Invalid Bid Amount",
        description: "Please enter a valid bid amount",
        variant: "destructive"
      });
      return;
    }

    setSubmittingBid(true);

    try {
      const bidResult = submitBid(postData.unique_id, {
        amount: parseFloat(bidAmount),
        priceType: bidPriceType,
        message: bidMessage
      });

      if (bidResult) {
        setBidAttempts(prev => prev + 1);
        setBidAmount('');
        setBidMessage('');

        toast({
          title: "Bid Submitted Successfully",
          description: `Your bid of Rp ${parseFloat(bidAmount).toLocaleString()} has been submitted`,
        });
      }
    } catch (error) {
      console.error('Error submitting bid:', error);
      toast({
        title: "Error",
        description: "Failed to submit bid. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleAcceptBid = (bidId: string) => {
    if (acceptBid(postData.unique_id, bidId)) {
      toast({
        title: "Bid Accepted",
        description: "The bid has been accepted. Redirecting to Payment Dashboard...",
      });
      // Auto-redirect to payment dashboard after deal is made
      setTimeout(() => {
        navigate('/dashboard#payments-pending');
      }, 1500);
    }
  };

  const handleCounterBid = (bidId: string, counterAmount: number, counterPriceType: string, counterMessage: string) => {
    if (counterBid(postData.unique_id, bidId, {
      amount: counterAmount,
      priceType: counterPriceType,
      message: counterMessage
    })) {
      toast({
        title: "Counter Offer Sent",
        description: "Your counter offer has been sent to the bidder.",
      });
      setCounterOpen(false);
      setCounterAmount('');
      setCounterMessage('');
      setBidIdForCounter(null);
    }
  };

  // Add handler for accepting counter offers with redirect
  const handleAcceptCounterOffer = (bidId: string) => {
    if (acceptCounterOffer(postData.unique_id, bidId)) {
      toast({
        title: "Counter Offer Accepted",
        description: "Deal finalized! Redirecting to Payment Dashboard...",
      });
      setTimeout(() => {
        navigate('/dashboard#payments-pending');
      }, 1500);
    }
  };

  const formatPricing = (type: string, amount: number | null) => {
    if (!amount) return "Price not specified";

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

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!postData) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Post Not Found</h1>
          <p className="text-muted-foreground mt-2">The requested post could not be found.</p>
          <Button onClick={handleBackToTimeline} className="mt-4">
            Back to Timeline
          </Button>
        </div>
      </div>
    );
  }

  const bids = getBidsForPost(postData.unique_id);
  const userBid = getUserBid(postData.unique_id);
  const canBid = canUserBid(postData.unique_id);
  const userBidAccepted = userBid?.status === 'accepted';
  const negotiation = getNegotiation(postData.unique_id);

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button onClick={handleBackToTimeline} variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Multi-Bidder Negotiation</h1>
              <p className="text-muted-foreground">
                {isOwner ? 'You are the owner' : 'You are bidding on this post'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant={isOwner ? "default" : "outline"}>
              {isOwner ? "Owner" : "Bidder"}
            </Badge>
            {!isOwner && (
              <Badge variant="outline">
                Bids: {bidAttempts}/{MAX_BID_ATTEMPTS}
              </Badge>
            )}
          </div>
        </div>

        {/* Post Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5" />
              Post Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">{postData.subject}</h3>
                <p className="text-muted-foreground">{postData.content}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{postData.user_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{postData.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    {formatPricing(postData.price_type, postData.price)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bid Form (for non-owners) */}
        {!isOwner && canBid && bidAttempts < MAX_BID_ATTEMPTS && (
          <Card>
            <CardHeader>
              <CardTitle>Submit Your Bid</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bidAmount">Bid Amount (Rp)</Label>
                    <Input
                      id="bidAmount"
                      type="number"
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      placeholder="Enter your bid amount"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bidPriceType">Price Type</Label>
                    <Select value={bidPriceType} onValueChange={setBidPriceType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Per Hour</SelectItem>
                        <SelectItem value="daily">Per Day</SelectItem>
                        <SelectItem value="weekly">Per Week</SelectItem>
                        <SelectItem value="monthly">Per Month</SelectItem>
                        <SelectItem value="per_session">Per Session</SelectItem>
                        <SelectItem value="fixed">Fixed Price</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="bidMessage">Message (Optional)</Label>
                  <Textarea
                    id="bidMessage"
                    value={bidMessage}
                    onChange={(e) => setBidMessage(e.target.value)}
                    placeholder="Add a message to your bid..."
                    rows={3}
                  />
                </div>

                <Button
                  onClick={handleSubmitBid}
                  disabled={submittingBid || !bidAmount}
                  className="w-full"
                >
                  {submittingBid ? "Submitting..." : "Submit Bid"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Current User's Bid */}
        {userBid && (
          <Card>
            <CardHeader>
              <CardTitle>Your Current Bid</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{formatPricing(userBid.priceType, userBid.amount)}</p>
                  <p className="text-sm text-muted-foreground">
                    Status: <Badge variant={userBid.status === 'pending' ? 'default' : 'secondary'}>
                      {userBid.status}
                    </Badge>
                  </p>
                  {userBid.status === 'countered' && userBid.counterOffer && (
                    <div className="mt-2 text-sm">
                      <div className="font-medium">Counter Offer</div>
                      <div>Amount: {formatPricing(userBid.counterOffer.priceType, userBid.counterOffer.amount)}</div>
                      {userBid.counterOffer.message && (
                        <div className="text-muted-foreground">
                          “{userBid.counterOffer.message}”
                        </div>
                      )}
                      <div className="mt-2">
                        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => acceptCounterOffer(postData.unique_id, userBid.id)}>
                          Accept Counter
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {userBidAccepted && (
                    <Button
                      onClick={() => navigate('/dashboard#payments-pending')}
                      className="bg-blue-600 hover:bg-blue-700"
                      size="sm"
                    >
                      Go to Payment Dashboard
                    </Button>
                  )}
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      {new Date(userBid.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bid History */}
        {negotiation && (
          <Card>
            <CardHeader>
              <CardTitle>Bid History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(isOwner ? negotiation.bids : negotiation.bids.filter(b => b.bidderId === user?.id)).map((b) => (
                  <div key={b.id} className="p-3 border rounded">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{isOwner ? b.bidderName : 'You'}</div>
                      <div className="text-xs text-muted-foreground">{new Date(b.timestamp).toLocaleString()}</div>
                    </div>
                    <div className="text-sm">Bid: {formatPricing(b.priceType, b.amount)}</div>
                    <div className="mt-1">
                      <Badge variant={b.status === 'pending' ? 'default' : 'secondary'}>{b.status}</Badge>
                    </div>
                    {b.message && <div className="text-sm text-muted-foreground mt-1">“{b.message}”</div>}
                    {b.counterOffer && (
                      <div className="mt-2 rounded border p-2 bg-muted/30">
                        <div className="text-sm font-medium">Owner countered:</div>
                        <div className="text-sm">{formatPricing(b.counterOffer.priceType, b.counterOffer.amount)}</div>
                        {b.counterOffer.message && (
                          <div className="text-sm text-muted-foreground">“{b.counterOffer.message}”</div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* All Bids (for owners) */}
        {isOwner && bids.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>All Bids ({bids.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {bids.map((bid) => (
                  <div key={bid.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{bid.bidderName}</span>
                        <Badge variant={bid.status === 'pending' ? 'default' : 'secondary'}>
                          {bid.status}
                        </Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {new Date(bid.timestamp).toLocaleString()}
                      </span>
                    </div>

                    <div className="mb-3">
                      <p className="font-medium text-lg">
                        {formatPricing(bid.priceType, bid.amount)}
                      </p>
                      {bid.message && (
                        <p className="text-sm text-muted-foreground mt-1">{bid.message}</p>
                      )}
                    </div>

                    {bid.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleAcceptBid(bid.id)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Accept Bid
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => { setBidIdForCounter(bid.id); setCounterOpen(true); setCounterAmount(String(bid.amount)); setCounterPriceType(bid.priceType); }}
                        >
                          <MessageCircle className="h-4 w-4 mr-1" />
                          Counter Offer
                        </Button>
                      </div>
                    )}
                    {bid.counterOffer && (
                      <div className="mt-2 text-sm rounded border p-2 bg-muted/30">
                        <div className="font-medium">Counter Offer</div>
                        <div>{formatPricing(bid.counterOffer.priceType, bid.counterOffer.amount)}</div>
                        {bid.counterOffer.message && (
                          <div className="text-muted-foreground">“{bid.counterOffer.message}”</div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* No Bids Yet */}
        {isOwner && bids.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>No Bids Yet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  No bids have been submitted for this post yet.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bid Limit Reached */}
        {!isOwner && bidAttempts >= MAX_BID_ATTEMPTS && (
          <Card>
            <CardHeader>
              <CardTitle>Maximum Bids Reached</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <XCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
                <p className="text-muted-foreground">
                  You have reached the maximum of {MAX_BID_ATTEMPTS} bid attempts for this post.
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Wait for the post owner to respond to your bids.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Counter Offer Modal */}
      <Dialog open={counterOpen} onOpenChange={setCounterOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Counter Offer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="counterAmount">Amount (Rp)</Label>
                <Input id="counterAmount" type="number" value={counterAmount} onChange={(e) => setCounterAmount(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="counterPriceType">Price Type</Label>
                <Select value={counterPriceType} onValueChange={setCounterPriceType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hourly">Per Hour</SelectItem>
                    <SelectItem value="daily">Per Day</SelectItem>
                    <SelectItem value="weekly">Per Week</SelectItem>
                    <SelectItem value="monthly">Per Month</SelectItem>
                    <SelectItem value="per_session">Per Session</SelectItem>
                    <SelectItem value="fixed">Fixed Price</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="counterMessage">Message (Optional)</Label>
              <Textarea id="counterMessage" value={counterMessage} onChange={(e) => setCounterMessage(e.target.value)} rows={3} placeholder="Add a message to your counter offer..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCounterOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!bidIdForCounter || !counterAmount) return;
              handleCounterBid(bidIdForCounter, parseFloat(counterAmount), counterPriceType, counterMessage);
            }}
            >
              Send Counter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 