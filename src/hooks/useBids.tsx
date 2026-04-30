import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface Bid {
  id: string;
  post_id: string;
  post_type: 'assignment' | 'timeline';
  bidder_id: string;
  amount: number;
  price_type: string | null;
  message: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  created_at: string;
  updated_at: string;
  // Joined dari profiles
  bidder_name?: string;
  bidder_avatar?: string | null;
}

interface SubmitBidParams {
  post_id: string;
  post_type: 'assignment' | 'timeline';
  amount: number;
  price_type?: string;
  message?: string;
}

interface UseBidsOptions {
  /** Jika diisi, otomatis load bids untuk post ini */
  post_id?: string;
  /** Filter bids milik user saat ini saja */
  myBidsOnly?: boolean;
}

/**
 * Hook untuk CRUD bids via Supabase.
 * Menggantikan localStorage di PrivateChat dan AssignmentMentoring.
 */
export function useBids(options: UseBidsOptions = {}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Fetch bids ──────────────────────────────────────────────────────────────
  const fetchBids = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      let query = supabase
        .from('bids')
        .select(`
          *,
          profiles!bids_bidder_id_fkey(full_name, avatar_url)
        `)
        .order('created_at', { ascending: false });

      if (options.post_id) {
        query = query.eq('post_id', options.post_id);
      }
      if (options.myBidsOnly) {
        query = query.eq('bidder_id', user.id);
      }

      const { data, error } = await query;

      if (error) throw error;

      const mapped: Bid[] = (data || []).map((row: any) => ({
        ...row,
        bidder_name: row.profiles?.full_name ?? 'Pengguna',
        bidder_avatar: row.profiles?.avatar_url ?? null,
      }));

      setBids(mapped);
    } catch (err) {
      console.error('[useBids] fetchBids error:', err);
    } finally {
      setLoading(false);
    }
  }, [user, options.post_id, options.myBidsOnly]);

  useEffect(() => {
    fetchBids();
  }, [fetchBids]);

  // ── Realtime subscription ────────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !options.post_id) return;

    const channel = supabase
      .channel(`bids:post:${options.post_id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bids',
          filter: `post_id=eq.${options.post_id}`,
        },
        () => {
          // Re-fetch untuk mendapatkan data join profiles terbaru
          fetchBids();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, options.post_id, fetchBids]);

  // ── Submit bid ──────────────────────────────────────────────────────────────
  const submitBid = useCallback(
    async ({ post_id, post_type, amount, price_type, message }: SubmitBidParams) => {
      if (!user) throw new Error('Harus login untuk bid');
      if (amount <= 0) throw new Error('Jumlah bid harus lebih dari 0');

      // Cek batas 3 bid per post per user
      const { count } = await supabase
        .from('bids')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', post_id)
        .eq('bidder_id', user.id)
        .neq('status', 'withdrawn');

      if ((count ?? 0) >= 3) {
        toast({
          title: 'Batas Bid Tercapai',
          description: 'Kamu sudah membuat 3 bid untuk postingan ini.',
          variant: 'destructive',
        });
        throw new Error('Max bids reached');
      }

      const { data, error } = await supabase
        .from('bids')
        .insert({
          post_id,
          post_type,
          bidder_id: user.id,
          amount,
          price_type: price_type ?? 'hourly',
          message: message ?? null,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: '✅ Bid Terkirim',
        description: `Bid ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount)} berhasil dikirim.`,
      });

      // Refresh list
      await fetchBids();
      return data;
    },
    [user, fetchBids, toast]
  );

  // ── Accept bid ──────────────────────────────────────────────────────────────
  const acceptBid = useCallback(
    async (bidId: string) => {
      if (!user) throw new Error('Harus login');

      // Tolak semua bid lain di post yang sama
      const bid = bids.find((b) => b.id === bidId);
      if (bid) {
        await supabase
          .from('bids')
          .update({ status: 'rejected' })
          .eq('post_id', bid.post_id)
          .neq('id', bidId);
      }

      const { error } = await supabase
        .from('bids')
        .update({ status: 'accepted' })
        .eq('id', bidId);

      if (error) throw error;

      toast({ title: '🤝 Bid Diterima', description: 'Bid telah diterima. Lanjutkan ke pembayaran.' });
      await fetchBids();
    },
    [user, bids, fetchBids, toast]
  );

  // ── Reject bid ──────────────────────────────────────────────────────────────
  const rejectBid = useCallback(
    async (bidId: string) => {
      const { error } = await supabase
        .from('bids')
        .update({ status: 'rejected' })
        .eq('id', bidId);

      if (error) throw error;

      toast({ title: 'Bid Ditolak', description: 'Bid telah ditolak.' });
      await fetchBids();
    },
    [fetchBids, toast]
  );

  // ── Withdraw bid (oleh bidder) ──────────────────────────────────────────────
  const withdrawBid = useCallback(
    async (bidId: string) => {
      if (!user) throw new Error('Harus login');

      const { error } = await supabase
        .from('bids')
        .update({ status: 'withdrawn' })
        .eq('id', bidId)
        .eq('bidder_id', user.id); // safety: hanya bisa withdraw bid sendiri

      if (error) throw error;

      toast({ title: 'Bid Dibatalkan', description: 'Bid berhasil dibatalkan.' });
      await fetchBids();
    },
    [user, fetchBids, toast]
  );

  const myBidCount = bids.filter(
    (b) => b.bidder_id === user?.id && b.status !== 'withdrawn'
  ).length;

  return {
    bids,
    loading,
    myBidCount,
    submitBid,
    acceptBid,
    rejectBid,
    withdrawBid,
    refetch: fetchBids,
  };
}
