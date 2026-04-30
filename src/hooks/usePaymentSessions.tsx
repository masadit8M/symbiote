import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { calculateFee } from '@/lib/feeCalculator';

export interface PaymentSession {
  id: string;
  unique_code: string;
  owner_id: string;
  owner_name: string;
  bidder_id: string;
  bidder_name: string;
  subject: string;
  description: string | null;
  amount: number;
  platform_fee: number;
  final_amount: number | null;
  transaction_type: 'helper_requester' | 'assignment_mentoring' | 'group_activity';
  status: 'awaiting_payment' | 'funded' | 'delivered' | 'released' | 'disputed' | 'cancelled';
  xendit_invoice_id: string | null;
  xendit_invoice_url: string | null;
  funded_at: string | null;
  helper_confirmed_at: string | null;
  payer_confirmed_at: string | null;
  released_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CreateSessionParams {
  unique_code: string;
  owner_id: string;
  owner_name: string;
  bidder_id: string;
  bidder_name: string;
  subject: string;
  description?: string;
  amount: number;
  transaction_type?: PaymentSession['transaction_type'];
}

/**
 * Hook untuk CRUD payment sessions via Supabase.
 * Menggantikan localStorage paymentSessions sepenuhnya.
 * Terintegrasi dengan Xendit via Edge Function.
 */
export function usePaymentSessions() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<PaymentSession[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Fetch ────────────────────────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('payment_sessions')
        .select('*')
        .or(`owner_id.eq.${user.id},bidder_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions((data || []) as PaymentSession[]);
    } catch (err) {
      console.error('[usePaymentSessions] fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // ── Realtime ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`payment_sessions:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payment_sessions' },
        (payload) => {
          const changed = payload.new as PaymentSession | null;
          if (
            changed &&
            (changed.owner_id === user.id || changed.bidder_id === user.id)
          ) {
            fetchSessions();
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, fetchSessions]);

  // ── Create session ───────────────────────────────────────────────────────────
  const createSession = useCallback(
    async (params: CreateSessionParams): Promise<PaymentSession> => {
      if (!user) throw new Error('Harus login');

      const txType = params.transaction_type ?? 'helper_requester';
      const feeResult = calculateFee(params.amount);
      const finalAmount = feeResult.helperReceives;

      const { data, error } = await supabase
        .from('payment_sessions')
        .insert({
          unique_code: params.unique_code,
          owner_id: params.owner_id,
          owner_name: params.owner_name,
          bidder_id: params.bidder_id,
          bidder_name: params.bidder_name,
          subject: params.subject,
          description: params.description ?? null,
          amount: params.amount,
          platform_fee: feeResult.platformFee,
          final_amount: finalAmount,
          transaction_type: txType,
          status: 'awaiting_payment',
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: '✅ Sesi Pembayaran Dibuat',
        description: `Sesi untuk "${params.subject}" berhasil dibuat.`,
      });

      await fetchSessions();
      return data as PaymentSession;
    },
    [user, fetchSessions, toast]
  );

  // ── Create Xendit Invoice ─────────────────────────────────────────────────────
  const createXenditInvoice = useCallback(
    async (sessionId: string, payerEmail: string) => {
      const session = sessions.find((s) => s.id === sessionId);
      if (!session) throw new Error('Session tidak ditemukan');

      const { data, error } = await supabase.functions.invoke(
        'create-xendit-invoice',
        {
          body: {
            session_id: sessionId,
            unique_code: session.unique_code,
            amount: session.amount,
            payer_name: session.bidder_name,
            payer_email: payerEmail,
            description: `Symbiote - ${session.subject} (${session.unique_code})`,
          },
        }
      );

      if (error) throw error;

      toast({
        title: '🔗 Link Pembayaran Siap',
        description: 'Kamu akan diarahkan ke halaman pembayaran Xendit.',
      });

      // Buka invoice URL
      if (data?.invoice_url) {
        window.open(data.invoice_url, '_blank');
      }

      await fetchSessions();
      return data;
    },
    [sessions, fetchSessions, toast]
  );

  // ── Mark service delivered (owner/helper) ─────────────────────────────────────
  const markDelivered = useCallback(
    async (sessionId: string) => {
      if (!user) throw new Error('Harus login');

      const { error } = await supabase
        .from('payment_sessions')
        .update({
          status: 'delivered',
          helper_confirmed_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .eq('owner_id', user.id); // hanya helper/owner yang bisa

      if (error) throw error;

      toast({
        title: '✓ Layanan Ditandai Selesai',
        description: 'Menunggu payer mengkonfirmasi penerimaan layanan.',
      });

      await fetchSessions();
    },
    [user, fetchSessions, toast]
  );

  // ── Confirm received (bidder/payer) → release payment ────────────────────────
  const confirmReceived = useCallback(
    async (sessionId: string) => {
      if (!user) throw new Error('Harus login');

      const session = sessions.find((s) => s.id === sessionId);
      if (!session) throw new Error('Session tidak ditemukan');

      // Update status → released
      const { error } = await supabase
        .from('payment_sessions')
        .update({
          status: 'released',
          payer_confirmed_at: new Date().toISOString(),
          released_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .eq('bidder_id', user.id);

      if (error) throw error;

      // Catat ke transaction_history
      await supabase.from('transaction_history').insert({
        session_id: sessionId,
        unique_code: session.unique_code,
        payer_id: session.bidder_id,
        payer_name: session.bidder_name,
        payee_id: session.owner_id,
        payee_name: session.owner_name,
        subject: session.subject,
        original_amount: session.amount,
        platform_fee: session.platform_fee,
        final_amount: session.final_amount ?? session.amount - session.platform_fee,
        status: 'completed',
        type: 'escrow_release',
        completed_at: new Date().toISOString(),
      });

      const finalFmt = new Intl.NumberFormat('id-ID', {
        style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
      }).format(session.final_amount ?? session.amount - session.platform_fee);

      toast({
        title: '💰 Pembayaran Dirilis!',
        description: `${finalFmt} dikirim ke ${session.owner_name}.`,
      });

      await fetchSessions();
    },
    [user, sessions, fetchSessions, toast]
  );

  // ── Cancel session ────────────────────────────────────────────────────────────
  const cancelSession = useCallback(
    async (sessionId: string) => {
      const { error } = await supabase
        .from('payment_sessions')
        .update({ status: 'cancelled' })
        .eq('id', sessionId)
        .or(`owner_id.eq.${user?.id},bidder_id.eq.${user?.id}`);

      if (error) throw error;

      toast({ title: 'Sesi Dibatalkan' });
      await fetchSessions();
    },
    [user, fetchSessions, toast]
  );

  const pendingSessions = sessions.filter(
    (s) => s.status === 'awaiting_payment' || s.status === 'funded' || s.status === 'delivered'
  );

  const completedSessions = sessions.filter(
    (s) => s.status === 'released' || s.status === 'cancelled'
  );

  return {
    sessions,
    pendingSessions,
    completedSessions,
    loading,
    createSession,
    createXenditInvoice,
    markDelivered,
    confirmReceived,
    cancelSession,
    refetch: fetchSessions,
  };
}
