import { useState } from 'react';
import { useAuth } from './useAuth';
import { useProfile } from './useProfile';
import { useToast } from './use-toast';
import { generateUniqueCode } from '@/lib/uniqueCodeUtils';

export interface SimpleBid {
  id: string;
  bidderId: string;
  bidderName: string;
  amount: number;
  priceType: string;
  uniqueCode: string;
  timestamp: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export const useSimpleNegotiation = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  
  const [bids, setBids] = useState<SimpleBid[]>([]);

  // Submit a bid
  const submitBid = (postData: {
    uniqueCode: string;
    subject: string;
    description: string;
    location: string;
    originalPrice: number;
    originalPriceType: string;
  }, bidData: {
    amount: number;
    priceType: string;
  }) => {
    if (!user || !profile) return null;

    const newBid: SimpleBid = {
      id: Date.now().toString(),
      bidderId: user.id,
      bidderName: profile.full_name || 'Unknown User',
      amount: bidData.amount,
      priceType: bidData.priceType,
      uniqueCode: generateUniqueCode({
        type: 'helper',
        userId: user.id,
        subject: postData.subject,
        description: `Bid for ${postData.subject}`,
        location: postData.location,
        price: bidData.amount,
        priceType: bidData.priceType,
        userName: profile.full_name || 'Unknown User'
      }),
      timestamp: new Date().toISOString(),
      status: 'pending'
    };

    setBids(prev => [...prev, newBid]);

    // Store in localStorage
    const existingBids = JSON.parse(localStorage.getItem('simpleBids') || '[]');
    existingBids.push(newBid);
    localStorage.setItem('simpleBids', JSON.stringify(existingBids));

    toast({
      title: "Bid Submitted",
      description: "Your bid has been submitted successfully",
    });

    return newBid;
  };

  // Accept a bid
  const acceptBid = (bid: SimpleBid) => {
    const updatedBids = bids.map(b => 
      b.id === bid.id ? { ...b, status: 'accepted' as const } : b
    );
    setBids(updatedBids);

    // Update localStorage
    const existingBids = JSON.parse(localStorage.getItem('simpleBids') || '[]');
    const updatedLocalBids = existingBids.map((b: any) => 
      b.id === bid.id ? { ...b, status: 'accepted' } : b
    );
    localStorage.setItem('simpleBids', JSON.stringify(updatedLocalBids));

    // Create payment card
    const paymentCard = {
      id: Date.now().toString(),
      uniqueCode: bid.uniqueCode,
      amount: bid.amount,
      priceType: bid.priceType,
      subject: 'Payment Ready',
      description: 'Deal accepted! Ready for payment.',
      timestamp: new Date().toISOString(),
      status: 'payment_ready'
    };

    // Store payment card
    const existingPayments = JSON.parse(localStorage.getItem('paymentCards') || '[]');
    existingPayments.push(paymentCard);
    localStorage.setItem('paymentCards', JSON.stringify(existingPayments));

    toast({
      title: "Deal Accepted",
      description: "Payment card has been created. Bidder can now proceed to payment.",
    });

    return paymentCard;
  };

  // Counter a bid
  const counterBid = (originalBid: SimpleBid, newAmount: number, newPriceType: string) => {
    const counterBid: SimpleBid = {
      id: Date.now().toString(),
      bidderId: user?.id || '',
      bidderName: profile?.full_name || 'Unknown User',
      amount: newAmount,
      priceType: newPriceType,
      uniqueCode: generateUniqueCode({
        type: 'helper',
        userId: user?.id || '',
        subject: 'Counter Bid',
        description: 'Counter bid response',
        location: 'Location',
        price: newAmount,
        priceType: newPriceType,
        userName: profile?.full_name || 'Unknown User'
      }),
      timestamp: new Date().toISOString(),
      status: 'pending'
    };

    setBids(prev => [...prev, counterBid]);

    // Store in localStorage
    const existingBids = JSON.parse(localStorage.getItem('simpleBids') || '[]');
    existingBids.push(counterBid);
    localStorage.setItem('simpleBids', JSON.stringify(existingBids));

    toast({
      title: "Counter Bid Sent",
      description: "Your counter bid has been sent",
    });

    return counterBid;
  };

  // Get bids for a specific post
  const getBidsForPost = (postUniqueCode: string) => {
    return bids.filter(bid => bid.uniqueCode === postUniqueCode);
  };

  // Load bids from localStorage
  const loadBids = () => {
    const storedBids = JSON.parse(localStorage.getItem('simpleBids') || '[]');
    setBids(storedBids);
  };

  return {
    bids,
    submitBid,
    acceptBid,
    counterBid,
    getBidsForPost,
    loadBids
  };
}; 