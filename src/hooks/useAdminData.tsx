import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useToast } from '@/hooks/use-toast';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface AdminPlatformStats {
  total_users: number;
  total_sessions: number;
  awaiting_payment: number;
  funded: number;
  delivered: number;
  released: number;
  disputed: number;
  cancelled: number;
  total_volume: number;
  total_platform_fees: number;
  total_activities: number;
  open_activities: number;
  total_bids: number;
  pending_bids: number;
}

export interface AdminPaymentSession {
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
  status: string;
  xendit_invoice_id: string | null;
  xendit_invoice_url: string | null;
  funded_at: string | null;
  released_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  user_id: string;
  full_name: string | null;
  username: string | null;
  role: string;
  email: string | null;
  created_at: string;
  active_modes: string[] | null;
  skills: unknown;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  payload: unknown;
  created_at: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────

export function useAdminData() {
  const { isAdmin, isChecking } = useIsAdmin();
  const { toast } = useToast();

  const [stats, setStats] = useState<AdminPlatformStats | null>(null);
  const [sessions, setSessions] = useState<AdminPaymentSession[]>([]);
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [auditLog, setAuditLog] = useState<AdminAuditLog[]>([]);

  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingAuditLog, setLoadingAuditLog] = useState(false);

  // ── Fetch platform stats via RPC ──────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingStats(true);
    try {
      const { data, error } = await supabase.rpc('get_admin_platform_stats');
      if (error) throw error;
      setStats(data as AdminPlatformStats);
    } catch (err) {
      console.error('[useAdminData] fetchStats error:', err);
    } finally {
      setLoadingStats(false);
    }
  }, [isAdmin]);

  // ── Fetch all payment sessions ────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingSessions(true);
    try {
      const { data, error } = await supabase
        .from('payment_sessions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      setSessions((data as AdminPaymentSession[]) ?? []);
    } catch (err) {
      console.error('[useAdminData] fetchSessions error:', err);
    } finally {
      setLoadingSessions(false);
    }
  }, [isAdmin]);

  // ── Fetch all user profiles ───────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, full_name, username, role, created_at, active_modes, skills')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      setUsers((data as AdminProfile[]) ?? []);
    } catch (err) {
      console.error('[useAdminData] fetchUsers error:', err);
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin]);

  // ── Fetch audit log ───────────────────────────────────────────────────────
  const fetchAuditLog = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAuditLog(true);
    try {
      const { data, error } = await supabase
        .from('admin_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      setAuditLog((data as AdminAuditLog[]) ?? []);
    } catch (err) {
      console.error('[useAdminData] fetchAuditLog error:', err);
    } finally {
      setLoadingAuditLog(false);
    }
  }, [isAdmin]);

  // ── Release escrow (update session status → released) ────────────────────
  const releaseEscrow = useCallback(async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('payment_sessions')
        .update({
          status: 'released',
          released_at: new Date().toISOString(),
        })
        .eq('id', sessionId);
      if (error) throw error;

      // Log ke audit
      await supabase.rpc('admin_log_action', {
        p_action: 'release_escrow',
        p_target_type: 'payment_session',
        p_target_id: sessionId,
        p_payload: { released_at: new Date().toISOString() },
      });

      toast({ title: '✅ Dana Dicairkan', description: 'Status sesi diubah ke released.' });
      await fetchSessions();
      await fetchStats();
    } catch (err) {
      console.error('[useAdminData] releaseEscrow error:', err);
      toast({ title: '❌ Gagal', description: 'Gagal mencairkan dana. Coba lagi.', variant: 'destructive' });
    }
  }, [fetchSessions, fetchStats, toast]);

  // ── Mark as disputed ──────────────────────────────────────────────────────
  const markDisputed = useCallback(async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('payment_sessions')
        .update({ status: 'disputed' })
        .eq('id', sessionId);
      if (error) throw error;

      await supabase.rpc('admin_log_action', {
        p_action: 'mark_disputed',
        p_target_type: 'payment_session',
        p_target_id: sessionId,
        p_payload: null,
      });

      toast({ title: '⚠️ Sesi Ditandai Sengketa', description: 'Status diubah ke disputed.' });
      await fetchSessions();
      await fetchStats();
    } catch (err) {
      console.error('[useAdminData] markDisputed error:', err);
      toast({ title: '❌ Gagal', description: 'Gagal menandai sengketa.', variant: 'destructive' });
    }
  }, [fetchSessions, fetchStats, toast]);

  // ── Refresh all ───────────────────────────────────────────────────────────
  const refreshAll = useCallback(async () => {
    await Promise.all([fetchStats(), fetchSessions(), fetchUsers(), fetchAuditLog()]);
  }, [fetchStats, fetchSessions, fetchUsers, fetchAuditLog]);

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (isAdmin && !isChecking) {
      refreshAll();
    }
  }, [isAdmin, isChecking, refreshAll]);

  return {
    // data
    stats,
    sessions,
    users,
    auditLog,
    // loading states
    loadingStats,
    loadingSessions,
    loadingUsers,
    loadingAuditLog,
    // actions
    releaseEscrow,
    markDisputed,
    refreshAll,
    fetchSessions,
    fetchUsers,
    fetchAuditLog,
  };
}
