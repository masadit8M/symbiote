import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { useProfile } from './useProfile';
import { useToast } from './use-toast';
import { generateUniqueCode } from '@/lib/uniqueCodeUtils';

export interface MultiBidderBid {
  id: string;
  bidderId: string;
  bidderName: string;
  bidderAvatar?: string;
  amount: number;
  priceType: string;
  uniqueCode: string;
  timestamp: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  message?: string; // Optional message from bidder
  counterOffer?: {
    amount: number;
    priceType: string;
    message?: string;
  };
}

export interface PostNegotiation {
  postId: string;
  postUniqueCode: string;
  subject: string;
  description: string;
  location: string;
  originalPrice: number;
  originalPriceType: string;
  ownerId: string;
  ownerName: string;
  status: 'active' | 'negotiating' | 'deal_made' | 'completed';
  bids: MultiBidderBid[];
  selectedBidderId?: string;
  dealAmount?: number;
  dealPriceType?: string;
  // Source of negotiation: 'assignment_mentoring' or 'helper_requester'
  source?: 'assignment_mentoring' | 'helper_requester';
}

export const useMultiBidderNegotiation = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const MAX_BID_ATTEMPTS = 3;

  const [negotiations, setNegotiations] = useState<PostNegotiation[]>([]);
  const [loading, setLoading] = useState(false);

  // Normalize raw object to PostNegotiation
  const normalizeNegotiation = (raw: any): PostNegotiation => ({
    postId: String(raw.postId),
    postUniqueCode: raw.postUniqueCode,
    subject: raw.subject,
    description: raw.description,
    location: raw.location,
    originalPrice: Number(raw.originalPrice || 0),
    originalPriceType: raw.originalPriceType,
    ownerId: raw.ownerId,
    ownerName: raw.ownerName,
    status: (raw.status || 'active') as PostNegotiation['status'],
    bids: (raw.bids || []) as MultiBidderBid[],
    selectedBidderId: raw.selectedBidderId,
    dealAmount: raw.dealAmount,
    dealPriceType: raw.dealPriceType,
    source: raw.source || 'helper_requester',
  });

  // Load negotiations from localStorage
  useEffect(() => {
    loadNegotiations();
  }, []);

  const loadNegotiations = () => {
    const stored = JSON.parse(localStorage.getItem('multiBidderNegotiations') || '[]');
    const normalized: PostNegotiation[] = (stored as any[]).map(n => normalizeNegotiation(n));
    setNegotiations(normalized);
  };

  const saveNegotiations = (newNegotiations: PostNegotiation[]) => {
    localStorage.setItem('multiBidderNegotiations', JSON.stringify(newNegotiations));
    setNegotiations(newNegotiations);
  };

  // Get or create negotiation for a post
  const getNegotiation = (postUniqueCode: string): PostNegotiation | null => {
    // Always read from localStorage to avoid stale in-memory state
    const stored = JSON.parse(localStorage.getItem('multiBidderNegotiations') || '[]');
    const fromStorage = (stored as any[]).map(n => normalizeNegotiation(n)).find(n => n.postUniqueCode === postUniqueCode);
    if (fromStorage) return fromStorage;
    return negotiations.find(n => n.postUniqueCode === postUniqueCode) || null;
  };

  // Create new negotiation
  const createNegotiation = (postData: {
    postId: string;
    postUniqueCode: string;
    subject: string;
    description: string;
    location: string;
    originalPrice: number;
    originalPriceType: string;
    ownerId: string;
    ownerName: string;
    source?: 'assignment_mentoring' | 'helper_requester';
  }): PostNegotiation => {
    // If exists in storage already, return it to prevent overwriting existing bids
    const existingListRaw: any[] = JSON.parse(localStorage.getItem('multiBidderNegotiations') || '[]');
    const existingList: PostNegotiation[] = existingListRaw.map(n => normalizeNegotiation(n));
    const existing = existingList.find(n => n.postUniqueCode === postData.postUniqueCode);
    if (existing) {
      setNegotiations(existingList);
      return existing;
    }

    const newNegotiation: PostNegotiation = {
      postId: postData.postId,
      postUniqueCode: postData.postUniqueCode,
      subject: postData.subject,
      description: postData.description,
      location: postData.location,
      originalPrice: postData.originalPrice,
      originalPriceType: postData.originalPriceType,
      ownerId: postData.ownerId,
      ownerName: postData.ownerName,
      status: 'active',
      bids: [],
      source: postData.source || 'helper_requester'
    };

    const updatedNegotiations = [...existingList, newNegotiation];
    saveNegotiations(updatedNegotiations);

    return newNegotiation;
  };

  // Submit a bid
  const submitBid = (postUniqueCode: string, bidData: {
    amount: number;
    priceType: string;
    message?: string;
  }): MultiBidderBid | null => {
    if (!user || !profile) return null;

    let negotiation = getNegotiation(postUniqueCode);

    // Create negotiation if it doesn't exist
    if (!negotiation) {
      toast({
        title: "Error",
        description: "Post not found for negotiation",
        variant: "destructive"
      });
      return null;
    }

    // Enforce max attempts per user
    const attemptsByUser = negotiation.bids.filter(b => b.bidderId === user.id).length;
    if (attemptsByUser >= MAX_BID_ATTEMPTS) {
      toast({
        title: "Maximum Bids Reached",
        description: `You have reached the maximum of ${MAX_BID_ATTEMPTS} bid attempts for this post.`,
        variant: "destructive"
      });
      return null;
    }

    // Check if user already has a pending bid
    const existingBid = negotiation.bids.find(bid =>
      bid.bidderId === user.id && bid.status === 'pending'
    );

    if (existingBid) {
      toast({
        title: "Bid Already Exists",
        description: "You already have a pending bid for this post",
        variant: "destructive"
      });
      return null;
    }

    const newBid: MultiBidderBid = {
      id: Date.now().toString(),
      bidderId: user.id,
      bidderName: profile.full_name || 'Unknown User',
      bidderAvatar: profile.avatar_url,
      amount: bidData.amount,
      priceType: bidData.priceType,
      uniqueCode: generateUniqueCode({
        type: 'helper',
        userId: user.id,
        subject: negotiation.subject,
        description: `Bid for ${negotiation.subject}`,
        location: negotiation.location,
        price: bidData.amount,
        priceType: bidData.priceType,
        userName: profile.full_name || 'Unknown User'
      }),
      timestamp: new Date().toISOString(),
      status: 'pending',
      message: bidData.message
    };

    // Update negotiation
    const updatedBids = [...negotiation.bids, newBid];
    const updatedNegotiation = {
      ...negotiation,
      bids: updatedBids,
      status: 'negotiating' as const
    };

    // Update based on storage list to avoid racing with unloaded state
    const listFromStorageRaw: any[] = JSON.parse(localStorage.getItem('multiBidderNegotiations') || '[]');
    const listFromStorage: PostNegotiation[] = listFromStorageRaw.map(n => normalizeNegotiation(n));
    const updatedNegotiations: PostNegotiation[] = listFromStorage.map((n) =>
      n.postUniqueCode === postUniqueCode ? updatedNegotiation : n
    );
    saveNegotiations(updatedNegotiations);

    // Create bid notification for the post creator
    const bidNotification = {
      id: Date.now().toString(),
      content: `[BID] Rp ${bidData.amount.toLocaleString()},-/${bidData.priceType} for ${negotiation.subject} - Code: ${postUniqueCode}`,
      sender_id: user.id,
      receiver_id: negotiation.ownerId, // Post creator receives the notification
      created_at: new Date().toISOString(),
      read_at: null,
      bidData: {
        amount: bidData.amount,
        priceType: bidData.priceType,
        subject: negotiation.subject,
        description: negotiation.description,
        location: negotiation.location,
        fromUser: profile.full_name || 'Unknown User',
        fromUserId: user.id,
        originalPrice: negotiation.originalPrice,
        originalPriceType: negotiation.originalPriceType,
        uniqueCode: postUniqueCode,
        postUniqueCode: postUniqueCode, // Add this as backup
        message: bidData.message
      },
      sender_profile: {
        user_id: user.id,
        full_name: profile.full_name || 'Unknown User',
        avatar_url: profile.avatar_url || null
      }
    };

    // Store bid notification in localStorage
    const existingBidMessages = JSON.parse(localStorage.getItem('bidMessages') || '[]');
    existingBidMessages.push(bidNotification);
    localStorage.setItem('bidMessages', JSON.stringify(existingBidMessages));

    // Dispatch event to refresh notifications
    window.dispatchEvent(new CustomEvent('bidNotificationAdded'));

    toast({
      title: "Bid Submitted",
      description: `Your bid of Rp ${bidData.amount.toLocaleString()} has been submitted`,
    });

    return newBid;
  };

  // Accept a specific bid
  const acceptBid = (postUniqueCode: string, bidId: string): boolean => {
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return false;

    const updatedBids = negotiation.bids.map(bid => {
      if (bid.id === bidId) {
        return { ...bid, status: 'accepted' as const };
      } else {
        return { ...bid, status: 'rejected' as const };
      }
    });

    const updatedNegotiation = {
      ...negotiation,
      bids: updatedBids,
      status: 'deal_made',
      selectedBidderId: bidId,
      dealAmount: updatedBids.find(b => b.id === bidId)?.amount,
      dealPriceType: updatedBids.find(b => b.id === bidId)?.priceType
    };

    const updatedNegotiations = negotiations.map(n =>
      n.postUniqueCode === postUniqueCode ? updatedNegotiation : n
    ) as PostNegotiation[];
    saveNegotiations(updatedNegotiations);

    // Notify the winning bidder that their bid was accepted and create a simple payment session
    const winnerBid = updatedBids.find(b => b.id === bidId);
    if (winnerBid) {
      // 1) Push a DEAL notification
      const dealNotification = {
        id: Date.now().toString(),
        content: `[DEAL] Your bid was accepted for ${negotiation.subject} - Code: ${postUniqueCode}`,
        sender_id: negotiation.ownerId,
        receiver_id: winnerBid.bidderId,
        created_at: new Date().toISOString(),
        read_at: null,
        bidData: {
          type: 'deal',
          amount: winnerBid.amount,
          priceType: winnerBid.priceType,
          subject: negotiation.subject,
          description: negotiation.description,
          location: negotiation.location,
          fromUser: negotiation.ownerName,
          fromUserId: negotiation.ownerId,
          originalPrice: negotiation.originalPrice,
          originalPriceType: negotiation.originalPriceType,
          uniqueCode: postUniqueCode,
          postUniqueCode: postUniqueCode
        },
        sender_profile: {
          user_id: negotiation.ownerId,
          full_name: negotiation.ownerName,
          avatar_url: null
        }
      };
      const existingBidMessages = JSON.parse(localStorage.getItem('bidMessages') || '[]');
      existingBidMessages.push(dealNotification);
      localStorage.setItem('bidMessages', JSON.stringify(existingBidMessages));
      window.dispatchEvent(new CustomEvent('bidNotificationAdded'));

      // 2) Create a lightweight payment session for demo flow
      const paymentSessions = JSON.parse(localStorage.getItem('paymentSessions') || '[]');
      const newSession = {
        id: `ps_${Date.now()}`,
        uniqueCode: postUniqueCode,
        ownerId: negotiation.ownerId,
        ownerName: negotiation.ownerName,
        bidderId: winnerBid.bidderId,
        bidderName: winnerBid.bidderName,
        amount: winnerBid.amount,
        priceType: winnerBid.priceType,
        subject: negotiation.subject,
        description: negotiation.description,
        status: 'awaiting_payment',
        created_at: new Date().toISOString(),
        // Transaction type for fee calculation: 'assignment_mentoring' = 2.5%, 'helper_requester' = 5%
        transactionType: (negotiation.source || 'helper_requester') as 'assignment_mentoring' | 'helper_requester'
      };
      console.log('💳 Creating payment session:', newSession);
      paymentSessions.push(newSession);
      localStorage.setItem('paymentSessions', JSON.stringify(paymentSessions));

      // Dispatch event to notify other components
      window.dispatchEvent(new CustomEvent('paymentSessionCreated', { detail: newSession }));
    }

    toast({
      title: "Deal Made!",
      description: "You have accepted a bid. Payment can now proceed.",
    });

    return true;
  };

  // Counter a bid (owner makes counter offer)
  const counterBid = (postUniqueCode: string, bidId: string, counterData: {
    amount: number;
    priceType: string;
    message?: string;
  }): boolean => {
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return false;

    const updatedBids = negotiation.bids.map(bid => {
      if (bid.id === bidId) {
        return {
          ...bid,
          status: 'countered' as const,
          counterOffer: {
            amount: counterData.amount,
            priceType: counterData.priceType,
            message: counterData.message
          }
        };
      }
      return bid;
    });

    const updatedNegotiation = {
      ...negotiation,
      bids: updatedBids
    };

    const updatedNegotiations = negotiations.map(n =>
      n.postUniqueCode === postUniqueCode ? updatedNegotiation : n
    ) as PostNegotiation[];
    saveNegotiations(updatedNegotiations);

    // Send counter-offer notification to the original bidder
    const targetBid = updatedBids.find(b => b.id === bidId);
    if (targetBid) {
      const counterNotification = {
        id: Date.now().toString(),
        content: `[COUNTER] Rp ${counterData.amount.toLocaleString()},-/${counterData.priceType} for ${negotiation.subject} - Code: ${postUniqueCode}`,
        sender_id: negotiation.ownerId,
        receiver_id: targetBid.bidderId,
        created_at: new Date().toISOString(),
        read_at: null,
        bidData: {
          amount: counterData.amount,
          priceType: counterData.priceType,
          subject: negotiation.subject,
          description: negotiation.description,
          location: negotiation.location,
          fromUser: negotiation.ownerName,
          fromUserId: negotiation.ownerId,
          originalPrice: negotiation.originalPrice,
          originalPriceType: negotiation.originalPriceType,
          uniqueCode: postUniqueCode,
          postUniqueCode: postUniqueCode,
          message: counterData.message,
          type: 'counter'
        },
        sender_profile: {
          user_id: negotiation.ownerId,
          full_name: negotiation.ownerName,
          avatar_url: null
        }
      };
      const existingBidMessages = JSON.parse(localStorage.getItem('bidMessages') || '[]');
      existingBidMessages.push(counterNotification);
      localStorage.setItem('bidMessages', JSON.stringify(existingBidMessages));
      window.dispatchEvent(new CustomEvent('bidNotificationAdded'));
    }

    toast({
      title: "Counter Offer Sent",
      description: "Your counter offer has been sent to the bidder",
    });

    return true;
  };

  // Accept counter offer (bidder accepts owner's counter)
  const acceptCounterOffer = (postUniqueCode: string, bidId: string): boolean => {
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return false;

    const updatedBids = negotiation.bids.map(bid => {
      if (bid.id === bidId) {
        return { ...bid, status: 'accepted' as const };
      } else {
        return { ...bid, status: 'rejected' as const };
      }
    });

    const updatedNegotiation: PostNegotiation = {
      ...negotiation,
      bids: updatedBids,
      status: 'deal_made',
      selectedBidderId: bidId,
      dealAmount: updatedBids.find(b => b.id === bidId)?.counterOffer?.amount,
      dealPriceType: updatedBids.find(b => b.id === bidId)?.counterOffer?.priceType
    };

    const updatedNegotiations: PostNegotiation[] = negotiations.map(n =>
      n.postUniqueCode === postUniqueCode ? updatedNegotiation : n
    );
    saveNegotiations(updatedNegotiations);

    toast({
      title: "Counter Offer Accepted!",
      description: "Deal is made! Payment can now proceed.",
    });

    return true;
  };

  // Get bids for a post
  const getBidsForPost = (postUniqueCode: string): MultiBidderBid[] => {
    const negotiation = getNegotiation(postUniqueCode);
    return negotiation?.bids || [];
  };

  // Hydrate negotiation bids from bid notifications stored in localStorage
  const syncBidsFromNotifications = (postUniqueCode: string): number => {
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return 0;
    const bidMessages = JSON.parse(localStorage.getItem('bidMessages') || '[]');
    if (!Array.isArray(bidMessages)) return 0;

    const existingIds = new Set(negotiation.bids.map(b => b.id));
    const newBids: MultiBidderBid[] = [];

    for (const msg of bidMessages) {
      const code = msg?.bidData?.postUniqueCode || msg?.bidData?.uniqueCode || msg?.content?.match(/[A-Z0-9]{12,}/)?.[0];
      if (code !== postUniqueCode) continue;
      const candidateId = String(msg.id);
      if (existingIds.has(candidateId)) continue;
      if (!msg?.bidData?.amount || !msg?.bidData?.priceType) continue;

      newBids.push({
        id: candidateId,
        bidderId: msg.sender_id,
        bidderName: msg.sender_profile?.full_name || 'Unknown User',
        bidderAvatar: msg.sender_profile?.avatar_url || undefined,
        amount: Number(msg.bidData.amount),
        priceType: msg.bidData.priceType,
        uniqueCode: msg.bidData.uniqueCode || postUniqueCode,
        timestamp: msg.created_at || new Date().toISOString(),
        status: 'pending',
        message: msg.bidData.message,
      });
    }

    if (newBids.length === 0) return 0;

    const merged: PostNegotiation = {
      ...negotiation,
      bids: [...negotiation.bids, ...newBids],
      status: negotiation.status === 'active' && newBids.length > 0 ? 'negotiating' : negotiation.status,
    };
    const listFromStorageRaw: any[] = JSON.parse(localStorage.getItem('multiBidderNegotiations') || '[]');
    const listFromStorage: PostNegotiation[] = listFromStorageRaw.map(n => normalizeNegotiation(n));
    const updatedNegotiations: PostNegotiation[] = listFromStorage.map(n => n.postUniqueCode === postUniqueCode ? merged : n);
    saveNegotiations(updatedNegotiations);
    return newBids.length;
  };

  // Get user's current bid for a post
  const getUserBid = (postUniqueCode: string): MultiBidderBid | null => {
    if (!user) return null;
    const bids = getBidsForPost(postUniqueCode);
    return bids.find(bid => bid.bidderId === user.id) || null;
  };

  // Check if user can bid (no existing pending bid)
  const canUserBid = (postUniqueCode: string): boolean => {
    if (!user) return false;
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return false;
    const attemptsByUser = negotiation.bids.filter(b => b.bidderId === user.id).length;
    if (attemptsByUser >= MAX_BID_ATTEMPTS) return false;
    const userBid = getUserBid(postUniqueCode);
    return !userBid || userBid.status !== 'pending';
  };

  // Get negotiation statistics
  const getNegotiationStats = (postUniqueCode: string) => {
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return null;

    const totalBids = negotiation.bids.length;
    const pendingBids = negotiation.bids.filter(b => b.status === 'pending').length;
    const acceptedBids = negotiation.bids.filter(b => b.status === 'accepted').length;
    const counteredBids = negotiation.bids.filter(b => b.status === 'countered').length;

    return {
      totalBids,
      pendingBids,
      acceptedBids,
      counteredBids,
      isOwner: negotiation.ownerId === user?.id,
      isDealMade: negotiation.status === 'deal_made'
    };
  };

  return {
    negotiations,
    getNegotiation,
    createNegotiation,
    submitBid,
    acceptBid,
    counterBid,
    acceptCounterOffer,
    getBidsForPost,
    getUserBid,
    canUserBid,
    getNegotiationStats,
    loadNegotiations,
    syncBidsFromNotifications,
    MAX_BID_ATTEMPTS,
    getUserBidAttempts: (postUniqueCode: string) => {
      const negotiation = getNegotiation(postUniqueCode);
      if (!negotiation || !user) return 0;
      return negotiation.bids.filter(b => b.bidderId === user.id).length;
    }
  };
}; 