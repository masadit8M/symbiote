import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Clock, MapPin, User, DollarSign, Edit3, Check, X, Handshake, Gavel, MessageSquare, Users } from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { MultiBidderBid, PostNegotiation } from '@/hooks/useMultiBidderNegotiation';

interface MultiBidderNegotiationCardProps {
  negotiation: PostNegotiation;
  currentUserId: string;
  isOwner: boolean;
  onBidSubmit?: (bidData: {
    amount: number;
    priceType: string;
    message?: string;
  }) => void;
  onAcceptBid?: (bidId: string) => void;
  onCounterBid?: (bidId: string, counterData: {
    amount: number;
    priceType: string;
    message?: string;
  }) => void;
  onAcceptCounterOffer?: (bidId: string) => void;
}

export const MultiBidderNegotiationCard: React.FC<MultiBidderNegotiationCardProps> = ({
  negotiation,
  currentUserId,
  isOwner,
  onBidSubmit,
  onAcceptBid,
  onCounterBid,
  onAcceptCounterOffer
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [bidAmount, setBidAmount] = useState(negotiation.originalPrice.toString());
  const [bidPriceType, setBidPriceType] = useState(negotiation.originalPriceType);
  const [bidMessage, setBidMessage] = useState('');
  const [showCounterForm, setShowCounterForm] = useState<string | null>(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterPriceType, setCounterPriceType] = useState('fixed');
  const [counterMessage, setCounterMessage] = useState('');

  const pricingTypes = [
    { value: 'hourly', label: 'Per Hour', suffix: '/hour' },
    { value: 'daily', label: 'Per Day', suffix: '/day' },
    { value: 'weekly', label: 'Per Week', suffix: '/week' },
    { value: 'fixed', label: 'Fixed Price', suffix: '' },
  ];

  const formatPricing = (type: string, amount: number) => {
    const typeObj = pricingTypes.find(t => t.value === type);
    return `${formatRupiah(amount)}${typeObj ? typeObj.suffix : ''}`;
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const handleStartBidding = () => {
    setIsEditing(true);
    setBidAmount(negotiation.originalPrice.toString());
    setBidPriceType(negotiation.originalPriceType);
    setBidMessage('');
  };

  const handleSubmitBid = () => {
    const amount = parseFloat(bidAmount);
    if (amount <= 0) return;

    onBidSubmit?.({
      amount,
      priceType: bidPriceType,
      message: bidMessage
    });
    setIsEditing(false);
  };

  const handleCancelBid = () => {
    setIsEditing(false);
    setBidAmount(negotiation.originalPrice.toString());
    setBidPriceType(negotiation.originalPriceType);
    setBidMessage('');
  };

  const handleAcceptBid = (bidId: string) => {
    onAcceptBid?.(bidId);
  };

  const handleStartCounter = (bidId: string, currentAmount: number, currentPriceType: string) => {
    setShowCounterForm(bidId);
    setCounterAmount(currentAmount.toString());
    setCounterPriceType(currentPriceType);
    setCounterMessage('');
  };

  const handleSubmitCounter = (bidId: string) => {
    const amount = parseFloat(counterAmount);
    if (amount <= 0) return;

    onCounterBid?.(bidId, {
      amount,
      priceType: counterPriceType,
      message: counterMessage
    });
    setShowCounterForm(null);
  };

  const handleCancelCounter = () => {
    setShowCounterForm(null);
  };

  const handleAcceptCounterOffer = (bidId: string) => {
    onAcceptCounterOffer?.(bidId);
  };

  const pendingBids = negotiation.bids.filter(bid => bid.status === 'pending');
  const counteredBids = negotiation.bids.filter(bid => bid.status === 'countered');
  const acceptedBids = negotiation.bids.filter(bid => bid.status === 'accepted');
  const userBid = negotiation.bids.find(bid => bid.bidderId === currentUserId);

  return (
    <div className="space-y-6">
      {/* Post Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>{negotiation.subject}</span>
                <Badge variant="outline">
                  {negotiation.bids.length} Bidders
                </Badge>
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {negotiation.description}
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold text-green-600">
                {formatPricing(negotiation.originalPriceType, negotiation.originalPrice)}
              </p>
              <p className="text-xs text-muted-foreground">Original Price</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <MapPin className="h-4 w-4" />
              <span>{negotiation.location}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="h-4 w-4" />
              <span>{new Date(negotiation.bids[0]?.timestamp || Date.now()).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center space-x-1">
              <User className="h-4 w-4" />
              <span>{negotiation.ownerName}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bidder Actions */}
      {!isOwner && !userBid && (
        <Card>
          <CardHeader>
            <CardTitle>Make Your Bid</CardTitle>
          </CardHeader>
          <CardContent>
            {isEditing ? (
              <div className="space-y-4">
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    placeholder="Your bid amount"
                    className="flex-1"
                  />
                  <Select value={bidPriceType} onValueChange={setBidPriceType}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {pricingTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Input
                  value={bidMessage}
                  onChange={(e) => setBidMessage(e.target.value)}
                  placeholder="Optional message to owner"
                />
                <div className="flex space-x-2">
                  <Button onClick={handleSubmitBid} className="flex-1">
                    <Check className="h-4 w-4 mr-2" />
                    Submit Bid
                  </Button>
                  <Button onClick={handleCancelBid} variant="outline" className="flex-1">
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button onClick={handleStartBidding} className="w-full">
                <Gavel className="h-4 w-4 mr-2" />
                Make a Bid
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* User's Current Bid */}
      {!isOwner && userBid && (
        <Card>
          <CardHeader>
            <CardTitle>Your Bid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{formatPricing(userBid.priceType, userBid.amount)}</p>
                  <p className="text-sm text-muted-foreground">
                    Status: <Badge variant={
                      userBid.status === 'accepted' ? 'default' : 
                      userBid.status === 'rejected' ? 'destructive' : 'outline'
                    }>{userBid.status}</Badge>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">
                    {new Date(userBid.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
              
              {userBid.message && (
                <div className="bg-muted p-3 rounded">
                  <p className="text-sm">{userBid.message}</p>
                </div>
              )}

              {userBid.status === 'countered' && userBid.counterOffer && (
                <div className="border-l-4 border-blue-500 pl-4 space-y-2">
                  <p className="font-medium text-blue-600">Counter Offer from Owner:</p>
                  <p className="text-lg font-semibold">
                    {formatPricing(userBid.counterOffer.priceType, userBid.counterOffer.amount)}
                  </p>
                  {userBid.counterOffer.message && (
                    <p className="text-sm text-muted-foreground">{userBid.counterOffer.message}</p>
                  )}
                  <Button 
                    onClick={() => handleAcceptCounterOffer(userBid.id)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Handshake className="h-4 w-4 mr-2" />
                    Accept Counter Offer
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

              {/* Owner Actions - Pending Bids */}
        {isOwner && pendingBids.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Pending Bids ({pendingBids.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto space-y-4">
                {pendingBids.map((bid) => (
                <div key={bid.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={bid.bidderAvatar} />
                        <AvatarFallback>{getInitials(bid.bidderName)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{bid.bidderName}</p>
                        <p className="text-lg font-semibold text-green-600">
                          {formatPricing(bid.priceType, bid.amount)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {new Date(bid.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {bid.message && (
                    <div className="bg-muted p-3 rounded">
                      <p className="text-sm">{bid.message}</p>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Button 
                      onClick={() => handleAcceptBid(bid.id)}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <Handshake className="h-4 w-4 mr-2" />
                      Accept Bid
                    </Button>
                    <Button 
                      onClick={() => handleStartCounter(bid.id, bid.amount, bid.priceType)}
                      variant="outline"
                      className="flex-1"
                    >
                      <Gavel className="h-4 w-4 mr-2" />
                      Counter Offer
                    </Button>
                  </div>

                  {showCounterForm === bid.id && (
                    <div className="border-t pt-4 space-y-3">
                      <div className="flex space-x-2">
                        <Input
                          type="number"
                          value={counterAmount}
                          onChange={(e) => setCounterAmount(e.target.value)}
                          placeholder="Counter amount"
                          className="flex-1"
                        />
                        <Select value={counterPriceType} onValueChange={setCounterPriceType}>
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {pricingTypes.map(type => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Input
                        value={counterMessage}
                        onChange={(e) => setCounterMessage(e.target.value)}
                        placeholder="Optional message to bidder"
                      />
                      <div className="flex space-x-2">
                        <Button 
                          onClick={() => handleSubmitCounter(bid.id)}
                          className="flex-1"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Send Counter Offer
                        </Button>
                        <Button 
                          onClick={handleCancelCounter}
                          variant="outline"
                          className="flex-1"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

              {/* Countered Bids */}
        {isOwner && counteredBids.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Counter Offers Sent ({counteredBids.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-64 overflow-y-auto space-y-4">
                {counteredBids.map((bid) => (
                <div key={bid.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={bid.bidderAvatar} />
                        <AvatarFallback>{getInitials(bid.bidderName)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{bid.bidderName}</p>
                        <p className="text-sm text-muted-foreground">
                          Original: {formatPricing(bid.priceType, bid.amount)}
                        </p>
                        {bid.counterOffer && (
                          <p className="text-lg font-semibold text-blue-600">
                            Counter: {formatPricing(bid.counterOffer.priceType, bid.counterOffer.amount)}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline">Waiting Response</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Accepted Bids */}
      {acceptedBids.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Deal Made!</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {acceptedBids.map((bid) => (
                <div key={bid.id} className="border rounded-lg p-4 space-y-3 bg-green-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={bid.bidderAvatar} />
                        <AvatarFallback>{getInitials(bid.bidderName)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{bid.bidderName}</p>
                        <p className="text-lg font-semibold text-green-600">
                          {formatPricing(bid.priceType, bid.amount)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="default" className="bg-green-600">Accepted</Badge>
                  </div>
                  
                  <Button className="w-full bg-green-600 hover:bg-green-700">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Proceed to Payment
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Negotiation Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Negotiation Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold">{negotiation.bids.length}</p>
              <p className="text-sm text-muted-foreground">Total Bids</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">{pendingBids.length}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-600">{counteredBids.length}</p>
              <p className="text-sm text-muted-foreground">Countered</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">{acceptedBids.length}</p>
              <p className="text-sm text-muted-foreground">Accepted</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 