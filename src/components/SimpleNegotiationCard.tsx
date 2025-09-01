import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Clock, MapPin, User, DollarSign, Edit3, Check, X, Handshake, Gavel } from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { generateUniqueCode } from '@/lib/uniqueCodeUtils';

interface SimpleNegotiationCardProps {
  // Original post data
  originalPost: {
    uniqueCode: string;
    userName: string;
    userAvatar?: string;
    subject: string;
    description: string;
    location: string;
    originalPrice: number;
    originalPriceType: string;
    timestamp: string;
  };
  // Current user info
  currentUser: {
    id: string;
    name: string;
  };
  // Whether current user is the owner
  isOwner: boolean;
  // Latest bid from parent (for owner to see)
  latestBidFromParent?: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  };
  // Callbacks
  onBidSubmit?: (bidData: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  }) => void;
  onAcceptBid?: (bidData: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  }) => void;
  onCounterBid?: (bidData: {
    amount: number;
    priceType: string;
    uniqueCode: string;
  }) => void;
}

export const SimpleNegotiationCard: React.FC<SimpleNegotiationCardProps> = ({
  originalPost,
  currentUser,
  isOwner,
  latestBidFromParent,
  onBidSubmit,
  onAcceptBid,
  onCounterBid
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [bidAmount, setBidAmount] = useState(originalPost.originalPrice.toString());
  const [bidPriceType, setBidPriceType] = useState(originalPost.originalPriceType);
  const [currentBid, setCurrentBid] = useState<{
    amount: number;
    priceType: string;
    uniqueCode: string;
  } | null>(null);
  const [latestBid, setLatestBid] = useState<{
    amount: number;
    priceType: string;
    uniqueCode: string;
  } | null>(latestBidFromParent || null);

  // Update latestBid when latestBidFromParent changes
  useEffect(() => {
    if (latestBidFromParent) {
      setLatestBid(latestBidFromParent);
    }
  }, [latestBidFromParent]);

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
    setBidAmount(originalPost.originalPrice.toString());
    setBidPriceType(originalPost.originalPriceType);
  };

  const handleSubmitBid = () => {
    const amount = parseFloat(bidAmount);
    if (amount <= 0) return;

    const bidData = {
      amount,
      priceType: bidPriceType,
      uniqueCode: generateUniqueCode({
        type: 'helper',
        userId: currentUser.id,
        subject: originalPost.subject,
        description: `Bid for ${originalPost.subject}`,
        location: originalPost.location,
        price: amount,
        priceType: bidPriceType,
        userName: currentUser.name
      })
    };

    setCurrentBid(bidData);
    setLatestBid(bidData);
    setIsEditing(false);
    onBidSubmit?.(bidData);
  };

  const handleCancelBid = () => {
    setIsEditing(false);
    setBidAmount(originalPost.originalPrice.toString());
    setBidPriceType(originalPost.originalPriceType);
  };

  const handleAcceptBid = () => {
    if (latestBid) {
      onAcceptBid?.(latestBid);
    }
  };

  const handleCounterBid = () => {
    if (latestBid) {
      setIsEditing(true);
      setBidAmount(latestBid.amount.toString());
      setBidPriceType(latestBid.priceType);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={originalPost.userAvatar} />
              <AvatarFallback>{getInitials(originalPost.userName)}</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-semibold text-sm">{originalPost.userName}</div>
              <div className="text-xs text-muted-foreground flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                {new Date(originalPost.timestamp).toLocaleDateString()}
              </div>
            </div>
          </div>
          <Badge variant="outline">Negotiation</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Subject */}
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{originalPost.subject}</span>
        </div>

        {/* Location */}
        <div className="flex items-center space-x-2">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{originalPost.location}</span>
        </div>

        {/* Price Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-4 w-4 text-green-600" />
              <span className="font-medium">Price</span>
            </div>
            {!isOwner && !isEditing && !currentBid && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleStartBidding}
                className="h-6 px-2"
              >
                <Edit3 className="h-3 w-3" />
              </Button>
            )}
          </div>

          {isEditing ? (
            <div className="space-y-2">
              <div className="flex space-x-2">
                <Input
                  type="number"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder="Your bid amount"
                  className="flex-1"
                />
                <Select value={bidPriceType} onValueChange={setBidPriceType}>
                  <SelectTrigger className="w-24">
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
              <div className="flex space-x-2">
                <Button size="sm" onClick={handleSubmitBid} className="flex-1">
                  <Check className="h-3 w-3 mr-1" />
                  Submit Bid
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancelBid} className="flex-1">
                  <X className="h-3 w-3 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : latestBid ? (
            <div className="space-y-2">
              <div className="text-lg font-semibold text-green-600">
                {formatPricing(latestBid.priceType, latestBid.amount)}
              </div>
              <div className="text-xs text-muted-foreground line-through">
                Original: {formatPricing(originalPost.originalPriceType, originalPost.originalPrice)}
              </div>
            </div>
          ) : (
            <div className="text-lg font-semibold text-green-600">
              {formatPricing(originalPost.originalPriceType, originalPost.originalPrice)}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
          {originalPost.description}
        </div>

        {/* Unique Code */}
        <div className="text-xs text-muted-foreground font-mono bg-muted p-2 rounded">
          Code: {originalPost.uniqueCode}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          {!isOwner && !currentBid && !isEditing && (
            <Button
              onClick={handleStartBidding}
              size="sm"
              className="flex-1"
            >
              Make a Bid
            </Button>
          )}

          {isOwner && latestBid && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleCounterBid}
              >
                <Gavel className="h-4 w-4 mr-1" />
                Counter Bid
              </Button>
              <Button
                size="sm"
                className="flex-1 bg-green-600 hover:bg-green-700"
                onClick={handleAcceptBid}
              >
                <Handshake className="h-4 w-4 mr-1" />
                Accept Bid
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}; 