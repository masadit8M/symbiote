import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Clock, MapPin, User, DollarSign, Edit3, Check, X } from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { generateUniqueCode, decodeUniqueCode } from '@/lib/uniqueCodeUtils';
import { useNegotiationStore } from '@/lib/negotiationStore';

interface EditableCardProps {
  postData: {
    uniqueCode: string;
    userName: string;
    userAvatar?: string;
    subject: string;
    description: string;
    location: string;
    price: number;
    priceType: string;
    timestamp: string;
    status?: 'active' | 'negotiating' | 'deal' | 'meet_demand';
  };
  isEditable?: boolean;
  onBidSubmit?: (bidData: {
    uniqueCode: string;
    amount: number;
    priceType: string;
    originalData: any;
  }) => void;
  onDealAccept?: (dealData: {
    uniqueCode: string;
    finalAmount: number;
    finalPriceType: string;
    originalData: any;
  }) => void;
  currentUserId?: string;
  isOwner?: boolean;
}

export const EditableCard: React.FC<EditableCardProps> = ({
  postData,
  isEditable = false,
  onBidSubmit,
  onDealAccept,
  currentUserId,
  isOwner = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedAmount, setEditedAmount] = useState(postData.price.toString());
  const [editedPriceType, setEditedPriceType] = useState(postData.priceType);
  const [showBidForm, setShowBidForm] = useState(false);
  const [bidAmount, setBidAmount] = useState('');
  const [bidPriceType, setBidPriceType] = useState('hourly');
  const { storePost } = useNegotiationStore();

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

  const handleEdit = () => {
    setIsEditing(true);
    setEditedAmount(postData.price.toString());
    setEditedPriceType(postData.priceType);
  };

  const handleSave = () => {
    const newAmount = parseFloat(editedAmount);
    if (newAmount <= 0) return;

    // Generate new unique code for the bid
    const bidData = {
      type: 'helper' as const,
      userId: currentUserId || '',
      subject: postData.subject,
      description: `Bid for ${postData.subject}`,
      location: postData.location,
      price: newAmount,
      priceType: editedPriceType,
      userName: 'Current User', // Will be replaced with actual user name
      timestamp: Date.now()
    };

    const newUniqueCode = generateUniqueCode(bidData);
    
    // Store the bid data
    storePost(newUniqueCode, bidData);

    // Call the bid submit callback
    onBidSubmit?.({
      uniqueCode: newUniqueCode,
      amount: newAmount,
      priceType: editedPriceType,
      originalData: postData
    });

    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedAmount(postData.price.toString());
    setEditedPriceType(postData.priceType);
  };

  const handleMakeBid = () => {
    setBidAmount(postData.price.toString());
    setBidPriceType(postData.priceType);
    setShowBidForm(true);
  };

  const handleSubmitBid = () => {
    const bidValue = parseFloat(bidAmount);
    if (bidValue <= 0) return;

    // Generate unique code for this bid
    const bidData = {
      type: 'helper' as const,
      userId: currentUserId || '',
      subject: postData.subject,
      description: `Bid for ${postData.subject}`,
      location: postData.location,
      price: bidValue,
      priceType: bidPriceType,
      userName: 'Current User',
      timestamp: Date.now()
    };

    const bidUniqueCode = generateUniqueCode(bidData);
    storePost(bidUniqueCode, bidData);

    onBidSubmit?.({
      uniqueCode: bidUniqueCode,
      amount: bidValue,
      priceType: bidPriceType,
      originalData: postData
    });

    setShowBidForm(false);
    setBidAmount('');
  };

  const handleAcceptDeal = () => {
    onDealAccept?.({
      uniqueCode: postData.uniqueCode,
      finalAmount: postData.price,
      finalPriceType: postData.priceType,
      originalData: postData
    });
  };

  const getStatusBadge = () => {
    switch (postData.status) {
      case 'meet_demand':
        return <Badge variant="default" className="bg-green-600">Meet Demand</Badge>;
      case 'deal':
        return <Badge variant="secondary">Deal</Badge>;
      case 'negotiating':
        return <Badge variant="outline">Negotiating</Badge>;
      default:
        return <Badge variant="default">Active</Badge>;
    }
  };

  const canMakeBid = !isOwner && postData.status !== 'meet_demand' && postData.status !== 'deal';
  const canEdit = isOwner && postData.status === 'active';

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={postData.userAvatar} />
              <AvatarFallback>{getInitials(postData.userName)}</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-semibold text-sm">{postData.userName}</div>
              <div className="text-xs text-muted-foreground flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                {new Date(postData.timestamp).toLocaleDateString()}
              </div>
            </div>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Subject */}
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{postData.subject}</span>
        </div>

        {/* Location */}
        <div className="flex items-center space-x-2">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{postData.location}</span>
        </div>

        {/* Price Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-4 w-4 text-green-600" />
              <span className="font-medium">Price</span>
            </div>
            {canEdit && !isEditing && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleEdit}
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
                  value={editedAmount}
                  onChange={(e) => setEditedAmount(e.target.value)}
                  placeholder="Amount"
                  className="flex-1"
                />
                <Select value={editedPriceType} onValueChange={setEditedPriceType}>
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
                <Button size="sm" onClick={handleSave} className="flex-1">
                  <Check className="h-3 w-3 mr-1" />
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel} className="flex-1">
                  <X className="h-3 w-3 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-lg font-semibold text-green-600">
              {formatPricing(postData.priceType, postData.price)}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
          {postData.description}
        </div>

        {/* Unique Code */}
        <div className="text-xs text-muted-foreground font-mono bg-muted p-2 rounded">
          Code: {postData.uniqueCode}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          {canMakeBid && !showBidForm && (
            <Button
              onClick={handleMakeBid}
              size="sm"
              className="flex-1"
            >
              Make a Bid (3 left)
            </Button>
          )}

          {postData.status === 'deal' && !isOwner && (
            <Button
              onClick={handleAcceptDeal}
              size="sm"
              className="flex-1"
              variant="default"
            >
              Accept Deal
            </Button>
          )}
        </div>

        {/* Bid Form */}
        {showBidForm && (
          <div className="space-y-2 border-t pt-3">
            <div className="text-sm font-medium">Make Your Bid</div>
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
                Submit Bid
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowBidForm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 