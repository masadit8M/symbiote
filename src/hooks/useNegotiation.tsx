import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { useProfile } from './useProfile';
import { useToast } from './use-toast';
import { generateUniqueCode, decodeUniqueCode } from '@/lib/uniqueCodeUtils';
import { useNegotiationStore } from '@/lib/negotiationStore';
import { supabase } from '@/integrations/supabase/client';

export interface NegotiationCard {
  uniqueCode: string;
  userName: string;
  userAvatar?: string;
  subject: string;
  description: string;
  location: string;
  price: number;
  priceType: string;
  timestamp: string;
  status: 'active' | 'negotiating' | 'deal' | 'meet_demand';
  originalPostId?: string;
  bidHistory?: BidHistory[];
}

export interface BidHistory {
  uniqueCode: string;
  amount: number;
  priceType: string;
  bidderId: string;
  bidderName: string;
  timestamp: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export const useNegotiation = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const { storePost, getStoredPost } = useNegotiationStore();
  
  const [cards, setCards] = useState<NegotiationCard[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch all negotiation cards for the current user
  const fetchNegotiationCards = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get posts from timeline_posts table with simpler query
      let { data: timelinePosts, error: timelineError } = await supabase
        .from('timeline_posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (timelineError) {
        console.error('Timeline posts error:', timelineError);
        // If database query fails, try to get from localStorage
        const storedPosts = JSON.parse(localStorage.getItem('negotiationStore') || '{}');
        const storedCards: NegotiationCard[] = Object.entries(storedPosts).map(([uniqueCode, postData]: [string, any]) => {
          const card: NegotiationCard = {
            uniqueCode,
            userName: postData.userName || 'Unknown User',
            userAvatar: null,
            subject: postData.subject || '',
            description: postData.description || '',
            location: postData.location || '',
            price: postData.price || 0,
            priceType: postData.priceType || 'hourly',
            timestamp: new Date(postData.timestamp).toISOString(),
            status: 'active',
            originalPostId: uniqueCode,
            bidHistory: []
          };
          return card;
        });
        
        setCards(storedCards);
        return;
      }

      // Transform posts into negotiation cards
      const negotiationCards: NegotiationCard[] = (timelinePosts || []).map(post => ({
        uniqueCode: post.unique_id || generateUniqueCode({
          type: post.type === 'helper_available' ? 'helper' : 'requester',
          userId: post.user_id,
          subject: post.subject || '',
          description: post.content,
          location: post.location || '',
          price: post.price || 0,
          priceType: post.price_type || 'hourly',
          userName: post.user_name || 'Unknown User',
        }),
        userName: post.user_name || 'Unknown User',
        userAvatar: post.user_avatar,
        subject: post.subject || '',
        description: post.content,
        location: post.location || '',
        price: post.price || 0,
        priceType: post.price_type || 'hourly',
        timestamp: post.created_at,
        status: post.status || 'active',
        originalPostId: post.id,
        bidHistory: []
      }));

      // Get bid history from localStorage
      const bidHistory = JSON.parse(localStorage.getItem('bidHistory') || '[]');
      
      // Merge bid history with cards
      const cardsWithBids = negotiationCards.map(card => {
        const cardBids = bidHistory.filter((bid: any) => bid.postUniqueCode === card.uniqueCode);
        return {
          ...card,
          bidHistory: cardBids
        };
      });

      setCards(cardsWithBids);
    } catch (error) {
      console.error('Error fetching negotiation cards:', error);
      toast({
        title: "Error",
        description: "Failed to load negotiation cards",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Create a new negotiation card (when user creates a post)
  const createNegotiationCard = async (postData: {
    type: 'helper' | 'requester';
    subject: string;
    description: string;
    location: string;
    price: number;
    priceType: string;
  }) => {
    if (!user || !profile) return null;

    try {
      // Generate unique code
      const uniqueCode = generateUniqueCode({
        type: postData.type,
        userId: user.id,
        subject: postData.subject,
        description: postData.description,
        location: postData.location,
        price: postData.price,
        priceType: postData.priceType,
        userName: profile.full_name || 'Unknown User',
      });

      // Store the post data
      storePost(uniqueCode, {
        type: postData.type,
        userId: user.id,
        subject: postData.subject,
        description: postData.description,
        location: postData.location,
        price: postData.price,
        priceType: postData.priceType,
        userName: profile.full_name || 'Unknown User',
        timestamp: Date.now()
      });

      // Create the card
      const newCard: NegotiationCard = {
        uniqueCode,
        userName: profile.full_name || 'Unknown User',
        userAvatar: profile.avatar_url,
        subject: postData.subject,
        description: postData.description,
        location: postData.location,
        price: postData.price,
        priceType: postData.priceType,
        timestamp: new Date().toISOString(),
        status: 'active',
        bidHistory: []
      };

      setCards(prev => [newCard, ...prev]);

      return newCard;
    } catch (error) {
      console.error('Error creating negotiation card:', error);
      toast({
        title: "Error",
        description: "Failed to create negotiation card",
        variant: "destructive",
      });
      return null;
    }
  };

  // Submit a bid for a card
  const submitBid = async (cardUniqueCode: string, bidData: {
    amount: number;
    priceType: string;
  }) => {
    if (!user || !profile) return;

    try {
      // Generate unique code for the bid
      const bidUniqueCode = generateUniqueCode({
        type: 'helper',
        userId: user.id,
        subject: 'Bid',
        description: `Bid for service`,
        location: 'Location',
        price: bidData.amount,
        priceType: bidData.priceType,
        userName: profile.full_name || 'Unknown User',
      });

      // Store the bid data
      storePost(bidUniqueCode, {
        type: 'helper',
        userId: user.id,
        subject: 'Bid',
        description: `Bid for service`,
        location: 'Location',
        price: bidData.amount,
        priceType: bidData.priceType,
        userName: profile.full_name || 'Unknown User',
        timestamp: Date.now()
      });

      // Create bid history entry
      const bidHistoryEntry: BidHistory = {
        uniqueCode: bidUniqueCode,
        amount: bidData.amount,
        priceType: bidData.priceType,
        bidderId: user.id,
        bidderName: profile.full_name || 'Unknown User',
        timestamp: new Date().toISOString(),
        status: 'pending'
      };

      // Update localStorage
      const existingBidHistory = JSON.parse(localStorage.getItem('bidHistory') || '[]');
      const updatedBidHistory = [...existingBidHistory, {
        ...bidHistoryEntry,
        postUniqueCode: cardUniqueCode
      }];
      localStorage.setItem('bidHistory', JSON.stringify(updatedBidHistory));

      // Update cards state
      setCards(prev => prev.map(card => {
        if (card.uniqueCode === cardUniqueCode) {
          return {
            ...card,
            status: 'negotiating',
            bidHistory: [...(card.bidHistory || []), bidHistoryEntry]
          };
        }
        return card;
      }));

      toast({
        title: "Bid Submitted",
        description: "Your bid has been submitted successfully",
      });

      return bidHistoryEntry;
    } catch (error) {
      console.error('Error submitting bid:', error);
      toast({
        title: "Error",
        description: "Failed to submit bid",
        variant: "destructive",
      });
      return null;
    }
  };

  // Accept a deal (when both parties agree)
  const acceptDeal = async (cardUniqueCode: string, finalBid: BidHistory) => {
    if (!user || !profile) return;

    try {
      // Update the card status to 'deal'
      setCards(prev => prev.map(card => {
        if (card.uniqueCode === cardUniqueCode) {
          return {
            ...card,
            status: 'deal',
            price: finalBid.amount,
            priceType: finalBid.priceType,
            bidHistory: card.bidHistory?.map(bid => 
              bid.uniqueCode === finalBid.uniqueCode 
                ? { ...bid, status: 'accepted' as const }
                : bid
            )
          };
        }
        return card;
      }));

      // Store deal information
      const dealInfo = {
        uniqueCode: cardUniqueCode,
        finalAmount: finalBid.amount,
        finalPriceType: finalBid.priceType,
        acceptedAt: new Date().toISOString(),
        acceptedBy: user.id,
        acceptedByName: profile.full_name || 'Unknown User'
      };

      const existingDeals = JSON.parse(localStorage.getItem('acceptedDeals') || '[]');
      existingDeals.push(dealInfo);
      localStorage.setItem('acceptedDeals', JSON.stringify(existingDeals));

      toast({
        title: "Deal Accepted",
        description: "The deal has been accepted. Proceed to payment.",
      });

      return dealInfo;
    } catch (error) {
      console.error('Error accepting deal:', error);
      toast({
        title: "Error",
        description: "Failed to accept deal",
        variant: "destructive",
      });
      return null;
    }
  };

  // Complete the deal (move to "Meet Demand" status)
  const completeDeal = async (cardUniqueCode: string) => {
    try {
      // Update card status to 'meet_demand'
      setCards(prev => prev.map(card => {
        if (card.uniqueCode === cardUniqueCode) {
          return {
            ...card,
            status: 'meet_demand'
          };
        }
        return card;
      }));

      // Update timeline post status in localStorage
      const timelinePosts = JSON.parse(localStorage.getItem('timelinePosts') || '[]');
      const updatedPosts = timelinePosts.map((post: any) => {
        if (post.uniqueCode === cardUniqueCode) {
          return { ...post, status: 'MEET DEMAND' };
        }
        return post;
      });
      localStorage.setItem('timelinePosts', JSON.stringify(updatedPosts));

      toast({
        title: "Deal Completed",
        description: "The deal has been completed successfully",
      });

      return true;
    } catch (error) {
      console.error('Error completing deal:', error);
      toast({
        title: "Error",
        description: "Failed to complete deal",
        variant: "destructive",
      });
      return false;
    }
  };

  // Get card by unique code (for payment processing)
  const getCardByUniqueCode = (uniqueCode: string): NegotiationCard | null => {
    return cards.find(card => card.uniqueCode === uniqueCode) || null;
  };

  // Get deal information by unique code
  const getDealByUniqueCode = (uniqueCode: string) => {
    const deals = JSON.parse(localStorage.getItem('acceptedDeals') || '[]');
    return deals.find((deal: any) => deal.uniqueCode === uniqueCode) || null;
  };

  useEffect(() => {
    fetchNegotiationCards();
  }, [user]);

  return {
    cards,
    loading,
    createNegotiationCard,
    submitBid,
    acceptDeal,
    completeDeal,
    getCardByUniqueCode,
    getDealByUniqueCode,
    fetchNegotiationCards
  };
}; 