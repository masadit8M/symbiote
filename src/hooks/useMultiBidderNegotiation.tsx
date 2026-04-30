/**
 * useMultiBidderNegotiation.tsx — v2 (Supabase)
 *
 * Phase 10: Migrasi total dari localStorage ke Supabase.
 *
 * Sebelumnya menggunakan:
 *   localStorage 'multiBidderNegotiations' → public.negotiations
 *   localStorage 'bidMessages'             → dihapus (Phase 8 Realtime)
 *   localStorage 'paymentSessions'         → public.payment_sessions
 *
 * API surface (return type) tetap sama agar consumer components
 * tidak perlu banyak berubah, hanya fungsi mutasi jadi async.
 */
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { useProfile } from './useProfile';
import { useToast } from './use-toast';
import { supabase } from '@/integrations/supabase/client';
import { generateUniqueCode } from '@/lib/uniqueCodeUtils';

// ─────────────────────────────────────────────────────────────────────────────
// Types (same as before — no change to consumer-facing shapes)
// ─────────────────────────────────────────────────────────────────────────────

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
  message?: string;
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
  source?: 'assignment_mentoring' | 'helper_requester';
}

// ─────────────────────────────────────────────────────────────────────────────
// DB row → domain type converters
// ─────────────────────────────────────────────────────────────────────────────

function dbOfferToBid(row: Record<string, unknown>): MultiBidderBid {
  return {
    id:           String(row.id),
    bidderId:     String(row.bidder_id),
    bidderName:   String(row.bidder_name ?? 'Unknown'),
    bidderAvatar: row.bidder_avatar_url as string | undefined,
    amount:       Number(row.amount),
    priceType:    String(row.price_type),
    uniqueCode:   String(row.unique_code ?? ''),
    timestamp:    String(row.created_at ?? new Date().toISOString()),
    status:       (row.status as MultiBidderBid['status']) ?? 'pending',
    message:      row.message as string | undefined,
    counterOffer: row.counter_amount ? {
      amount:    Number(row.counter_amount),
      priceType: String(row.counter_price_type ?? ''),
      message:   row.counter_message as string | undefined,
    } : undefined,
  };
}

function dbRowToNegotiation(
  row: Record<string, unknown>,
  offers: Record<string, unknown>[],
  ownerName: string,
): PostNegotiation {
  return {
    postId:           String(row.id),
    postUniqueCode:   String(row.post_unique_code),
    subject:          String(row.subject ?? ''),
    description:      String(row.description ?? ''),
    location:         String(row.location ?? ''),
    originalPrice:    Number(row.original_price ?? 0),
    originalPriceType:String(row.original_price_type ?? 'hour'),
    ownerId:          String(row.owner_id),
    ownerName,
    status:           (row.status as PostNegotiation['status']) ?? 'active',
    bids:             offers.map(o => dbOfferToBid(o)),
    selectedBidderId: row.selected_bidder_id as string | undefined,
    dealAmount:       row.deal_amount ? Number(row.deal_amount) : undefined,
    dealPriceType:    row.deal_price_type as string | undefined,
    source:           (row.source as PostNegotiation['source']) ?? 'helper_requester',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────

export const useMultiBidderNegotiation = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const MAX_BID_ATTEMPTS = 3;

  const [negotiations, setNegotiations] = useState<PostNegotiation[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Load negotiations from DB ──────────────────────────────────────────────
  const loadNegotiations = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);

      // All negotiations where user is owner OR has placed a bid
      const { data: negRows, error: negErr } = await supabase
        .from('negotiations')
        .select('*')
        .order('created_at', { ascending: false });
      if (negErr) throw negErr;

      const { data: offerRows, error: offerErr } = await supabase
        .from('bid_offers')
        .select('*')
        .order('created_at', { ascending: true });
      if (offerErr) throw offerErr;

      const result: PostNegotiation[] = (negRows ?? []).map(neg => {
        const offers = (offerRows ?? []).filter(
          o => o.negotiation_id === neg.id
        ) as Record<string, unknown>[];
        const ownerName = profile?.full_name ?? 'Unknown';
        return dbRowToNegotiation(neg as Record<string, unknown>, offers, ownerName);
      });

      setNegotiations(result);
    } catch (err) {
      console.error('[useMultiBidderNegotiation] loadNegotiations:', err);
    } finally {
      setLoading(false);
    }
  }, [user, profile]);

  useEffect(() => {
    loadNegotiations();
  }, [loadNegotiations]);

  // ── getNegotiation (sync — from state) ────────────────────────────────────
  const getNegotiation = (postUniqueCode: string): PostNegotiation | null =>
    negotiations.find(n => n.postUniqueCode === postUniqueCode) ?? null;

  // ── fetchNegotiation (async — single fetch) ────────────────────────────────
  const fetchNegotiation = async (postUniqueCode: string): Promise<PostNegotiation | null> => {
    const { data: negRow, error } = await supabase
      .from('negotiations')
      .select('*')
      .eq('post_unique_code', postUniqueCode)
      .single();
    if (error || !negRow) return null;

    const { data: offers } = await supabase
      .from('bid_offers')
      .select('*')
      .eq('negotiation_id', negRow.id)
      .order('created_at', { ascending: true });

    return dbRowToNegotiation(
      negRow as Record<string, unknown>,
      (offers ?? []) as Record<string, unknown>[],
      profile?.full_name ?? 'Unknown',
    );
  };

  // ── createNegotiation ─────────────────────────────────────────────────────
  const createNegotiation = async (postData: {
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
  }): Promise<PostNegotiation | null> => {
    // Return existing if already in state
    const existing = getNegotiation(postData.postUniqueCode);
    if (existing) return existing;

    try {
      const { data, error } = await supabase
        .from('negotiations')
        .upsert(
          {
            post_unique_code:    postData.postUniqueCode,
            subject:             postData.subject,
            description:         postData.description,
            location:            postData.location,
            original_price:      postData.originalPrice,
            original_price_type: postData.originalPriceType,
            owner_id:            postData.ownerId,
            status:              'active',
            source:              postData.source ?? 'helper_requester',
          },
          { onConflict: 'post_unique_code' }
        )
        .select()
        .single();
      if (error) throw error;

      const newNeg: PostNegotiation = {
        postId:           String(data.id),
        postUniqueCode:   data.post_unique_code,
        subject:          data.subject,
        description:      data.description,
        location:         data.location,
        originalPrice:    Number(data.original_price),
        originalPriceType:data.original_price_type,
        ownerId:          data.owner_id,
        ownerName:        postData.ownerName,
        status:           data.status,
        bids:             [],
        source:           data.source,
      };

      setNegotiations(prev => {
        if (prev.some(n => n.postUniqueCode === newNeg.postUniqueCode)) return prev;
        return [newNeg, ...prev];
      });

      return newNeg;
    } catch (err) {
      console.error('[useMultiBidderNegotiation] createNegotiation:', err);
      return null;
    }
  };

  // ── submitBid ─────────────────────────────────────────────────────────────
  const submitBid = async (
    postUniqueCode: string,
    bidData: { amount: number; priceType: string; message?: string },
  ): Promise<MultiBidderBid | null> => {
    if (!user || !profile) return null;

    // Fetch fresh from DB
    const negotiation = await fetchNegotiation(postUniqueCode);
    if (!negotiation) {
      toast({ title: 'Error', description: 'Post tidak ditemukan', variant: 'destructive' });
      return null;
    }

    // Max bid attempts
    const attemptsByUser = negotiation.bids.filter(b => b.bidderId === user.id).length;
    if (attemptsByUser >= MAX_BID_ATTEMPTS) {
      toast({
        title: 'Batas Bid Tercapai',
        description: `Maksimal ${MAX_BID_ATTEMPTS} bid per postingan.`,
        variant: 'destructive',
      });
      return null;
    }

    // Existing pending bid
    if (negotiation.bids.some(b => b.bidderId === user.id && b.status === 'pending')) {
      toast({
        title: 'Bid Sudah Ada',
        description: 'Kamu sudah punya bid pending untuk postingan ini.',
        variant: 'destructive',
      });
      return null;
    }

    const bidUniqueCode = generateUniqueCode({
      type: 'helper',
      userId: user.id,
      subject: negotiation.subject,
      description: `Bid for ${negotiation.subject}`,
      location: negotiation.location,
      price: bidData.amount,
      priceType: bidData.priceType,
      userName: profile.full_name ?? 'Unknown',
    });

    try {
      // 1) Update negotiation status → negotiating
      await supabase
        .from('negotiations')
        .update({ status: 'negotiating' })
        .eq('post_unique_code', postUniqueCode)
        .eq('status', 'active'); // only if still active

      // 2) Insert bid offer
      const { data: offerRow, error } = await supabase
        .from('bid_offers')
        .insert({
          negotiation_id:   negotiation.postId,
          post_unique_code: postUniqueCode,
          bidder_id:        user.id,
          bidder_name:      profile.full_name ?? 'Unknown',
          bidder_avatar_url:profile.avatar_url ?? null,
          amount:           bidData.amount,
          price_type:       bidData.priceType,
          unique_code:      bidUniqueCode,
          status:           'pending',
          message:          bidData.message ?? null,
        })
        .select()
        .single();
      if (error) throw error;

      const newBid = dbOfferToBid(offerRow as Record<string, unknown>);

      // Update local state
      setNegotiations(prev =>
        prev.map(n =>
          n.postUniqueCode === postUniqueCode
            ? { ...n, status: 'negotiating', bids: [...n.bids, newBid] }
            : n
        )
      );

      toast({
        title: '✅ Bid Dikirim',
        description: `Bid Rp ${bidData.amount.toLocaleString()} berhasil dikirim`,
      });

      return newBid;
    } catch (err) {
      console.error('[useMultiBidderNegotiation] submitBid:', err);
      toast({ title: 'Error', description: 'Gagal mengirim bid', variant: 'destructive' });
      return null;
    }
  };

  // ── acceptBid ─────────────────────────────────────────────────────────────
  const acceptBid = async (postUniqueCode: string, bidId: string): Promise<boolean> => {
    const negotiation = await fetchNegotiation(postUniqueCode);
    if (!negotiation) return false;

    const winnerBid = negotiation.bids.find(b => b.id === bidId);
    if (!winnerBid) return false;

    try {
      // 1) Mark winner as accepted, others as rejected
      await supabase
        .from('bid_offers')
        .update({ status: 'rejected' })
        .eq('post_unique_code', postUniqueCode)
        .neq('id', bidId);

      await supabase
        .from('bid_offers')
        .update({ status: 'accepted' })
        .eq('id', bidId);

      // 2) Update negotiation → deal_made
      await supabase
        .from('negotiations')
        .update({
          status:             'deal_made',
          selected_bidder_id: winnerBid.bidderId,
          deal_amount:        winnerBid.amount,
          deal_price_type:    winnerBid.priceType,
        })
        .eq('post_unique_code', postUniqueCode);

      // 3) Create payment session in DB
      await supabase
        .from('payment_sessions')
        .insert({
          unique_code:      postUniqueCode,
          owner_id:         negotiation.ownerId,
          bidder_id:        winnerBid.bidderId,
          amount:           winnerBid.amount,
          price_type:       winnerBid.priceType,
          subject:          negotiation.subject,
          status:           'awaiting_payment',
          transaction_type: negotiation.source ?? 'helper_requester',
        })
        .select()
        .single();
      // Non-fatal if payment session insert fails (schema may differ)

      // 4) Update local state
      await loadNegotiations();

      toast({ title: '🤝 Deal!', description: 'Bid diterima. Proses pembayaran dapat dimulai.' });
      return true;
    } catch (err) {
      console.error('[useMultiBidderNegotiation] acceptBid:', err);
      toast({ title: 'Error', description: 'Gagal menerima bid', variant: 'destructive' });
      return false;
    }
  };

  // ── counterBid ────────────────────────────────────────────────────────────
  const counterBid = async (
    postUniqueCode: string,
    bidId: string,
    counterData: { amount: number; priceType: string; message?: string },
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('bid_offers')
        .update({
          status:             'countered',
          counter_amount:     counterData.amount,
          counter_price_type: counterData.priceType,
          counter_message:    counterData.message ?? null,
        })
        .eq('id', bidId);
      if (error) throw error;

      await loadNegotiations();
      toast({ title: '↩️ Counter Offer Dikirim', description: 'Tawaran balik sudah dikirim.' });
      return true;
    } catch (err) {
      console.error('[useMultiBidderNegotiation] counterBid:', err);
      toast({ title: 'Error', description: 'Gagal mengirim counter offer', variant: 'destructive' });
      return false;
    }
  };

  // ── acceptCounterOffer ────────────────────────────────────────────────────
  const acceptCounterOffer = async (postUniqueCode: string, bidId: string): Promise<boolean> => {
    const negotiation = await fetchNegotiation(postUniqueCode);
    if (!negotiation) return false;

    const bid = negotiation.bids.find(b => b.id === bidId);
    if (!bid?.counterOffer) return false;

    try {
      await supabase
        .from('bid_offers')
        .update({ status: 'rejected' })
        .eq('post_unique_code', postUniqueCode)
        .neq('id', bidId);

      await supabase
        .from('bid_offers')
        .update({ status: 'accepted' })
        .eq('id', bidId);

      await supabase
        .from('negotiations')
        .update({
          status:             'deal_made',
          selected_bidder_id: bid.bidderId,
          deal_amount:        bid.counterOffer.amount,
          deal_price_type:    bid.counterOffer.priceType,
        })
        .eq('post_unique_code', postUniqueCode);

      await loadNegotiations();
      toast({ title: '✅ Counter Offer Diterima!', description: 'Deal dibuat! Pembayaran dapat dilanjutkan.' });
      return true;
    } catch (err) {
      console.error('[useMultiBidderNegotiation] acceptCounterOffer:', err);
      toast({ title: 'Error', description: 'Gagal menerima counter offer', variant: 'destructive' });
      return false;
    }
  };

  // ── Read-only helpers (sync) ───────────────────────────────────────────────
  const getBidsForPost = (postUniqueCode: string): MultiBidderBid[] =>
    getNegotiation(postUniqueCode)?.bids ?? [];

  const getUserBid = (postUniqueCode: string): MultiBidderBid | null => {
    if (!user) return null;
    return getBidsForPost(postUniqueCode).find(b => b.bidderId === user.id) ?? null;
  };

  const canUserBid = (postUniqueCode: string): boolean => {
    if (!user) return false;
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return false;
    const attempts = negotiation.bids.filter(b => b.bidderId === user.id).length;
    if (attempts >= MAX_BID_ATTEMPTS) return false;
    const userBid = getUserBid(postUniqueCode);
    return !userBid || userBid.status !== 'pending';
  };

  const getNegotiationStats = (postUniqueCode: string) => {
    const negotiation = getNegotiation(postUniqueCode);
    if (!negotiation) return null;
    const { bids } = negotiation;
    return {
      totalBids:    bids.length,
      pendingBids:  bids.filter(b => b.status === 'pending').length,
      acceptedBids: bids.filter(b => b.status === 'accepted').length,
      counteredBids:bids.filter(b => b.status === 'countered').length,
      isOwner:      negotiation.ownerId === user?.id,
      isDealMade:   negotiation.status === 'deal_made',
    };
  };

  // ── Deprecated no-op (kept for backward compat) ───────────────────────────
  const syncBidsFromNotifications = (_postUniqueCode: string): number => {
    console.warn('[useMultiBidderNegotiation] syncBidsFromNotifications: deprecated — use loadNegotiations()');
    return 0;
  };

  return {
    negotiations,
    loading,
    getNegotiation,
    fetchNegotiation,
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
    syncBidsFromNotifications, // deprecated no-op
    MAX_BID_ATTEMPTS,
    getUserBidAttempts: (postUniqueCode: string) => {
      const negotiation = getNegotiation(postUniqueCode);
      if (!negotiation || !user) return 0;
      return negotiation.bids.filter(b => b.bidderId === user.id).length;
    },
  };
};