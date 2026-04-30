/**
 * useRealtimeNotifications.tsx
 *
 * Hook terpusat untuk notifikasi real-time via Supabase Realtime.
 * Mendengarkan perubahan pada:
 *   - bids          → bid baru masuk ke postingan kita
 *   - payment_sessions → status escrow berubah
 *   - group_activities → aktivitas baru dibuat
 *
 * Notifikasi disimpan di state lokal (in-memory) dan TIDAK di localStorage.
 * Setiap kali user refresh, notifikasi dimuat ulang dari DB (query recent rows).
 */
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type NotifType =
  | 'bid_received'
  | 'bid_accepted'
  | 'bid_rejected'
  | 'payment_funded'
  | 'payment_released'
  | 'payment_disputed'
  | 'activity_new';

export interface AppNotification {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  link?: string;          // navigasi saat diklik
  read: boolean;
  createdAt: string;
  meta?: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper builders
// ─────────────────────────────────────────────────────────────────────────────

function makeBidNotif(row: Record<string, unknown>, userId: string): AppNotification | null {
  // Hanya notifikasi jika bid untuk postingan MILIK current user (owner_id)
  if (row.owner_id !== userId) return null;
  const uniqueCode = (row.unique_code as string) ?? '';
  return {
    id: `bid-${row.id}`,
    type: 'bid_received',
    title: '💼 Bid Baru Masuk',
    body: `Ada penawaran baru untuk ${row.subject ?? 'postinganmu'} — ${uniqueCode}`,
    link: uniqueCode ? `/negotiation?code=${uniqueCode}` : undefined,
    read: false,
    createdAt: (row.created_at as string) ?? new Date().toISOString(),
    meta: { uniqueCode, bidId: row.id },
  };
}

function makeSessionNotif(
  row: Record<string, unknown>,
  userId: string
): AppNotification | null {
  const status = row.status as string;
  const code   = (row.unique_code as string) ?? '';
  const isOwner  = row.owner_id  === userId;
  const isBidder = row.bidder_id === userId;
  if (!isOwner && !isBidder) return null;

  const MAP: Partial<Record<string, { type: NotifType; title: string; body: string }>> = {
    funded: {
      type: 'payment_funded',
      title: '💰 Dana Masuk ke Escrow',
      body: `Sesi ${code} — dana sudah masuk, segera mulai pekerjaanmu.`,
    },
    released: {
      type: 'payment_released',
      title: '✅ Dana Dicairkan',
      body: `Sesi ${code} — pembayaran berhasil dicairkan ke Helper.`,
    },
    disputed: {
      type: 'payment_disputed',
      title: '⚠️ Sesi Sengketa',
      body: `Sesi ${code} ditandai sengketa. Admin akan meninjau.`,
    },
  };

  const info = MAP[status];
  if (!info) return null;

  return {
    id: `session-${row.id}-${status}`,
    type: info.type,
    title: info.title,
    body: info.body,
    link: `/payment-settings`,
    read: false,
    createdAt: (row.updated_at as string) ?? new Date().toISOString(),
    meta: { sessionId: row.id, code },
  };
}

function makeActivityNotif(row: Record<string, unknown>): AppNotification {
  return {
    id: `activity-${row.id}`,
    type: 'activity_new',
    title: '🎯 Aktivitas Baru',
    body: `"${row.title ?? 'Aktivitas'}" tersedia di kotamu.`,
    link: `/dashboard`,
    read: false,
    createdAt: (row.created_at as string) ?? new Date().toISOString(),
    meta: { activityId: row.id },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────

const MAX_NOTIFS = 50; // jaga memory

export function useRealtimeNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const unreadCount = notifications.filter(n => !n.read).length;

  // ── Add helper ────────────────────────────────────────────────────────────
  const addNotif = useCallback((notif: AppNotification | null) => {
    if (!notif) return;
    setNotifications(prev => {
      // deduplicate by id
      if (prev.some(n => n.id === notif.id)) return prev;
      return [notif, ...prev].slice(0, MAX_NOTIFS);
    });
  }, []);

  // ── Mark read ────────────────────────────────────────────────────────────
  const markRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => setNotifications([]), []);

  // ── Load recent from DB on mount ─────────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    const loadRecent = async () => {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 hari

      // Bids untuk postingan milik user
      const { data: bids } = await supabase
        .from('bids')
        .select('id, unique_code, owner_id, subject, created_at')
        .eq('owner_id', user.id)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(10);

      (bids ?? []).forEach(row =>
        addNotif(makeBidNotif(row as Record<string, unknown>, user.id))
      );

      // Payment sessions yang relevan
      const { data: sessions } = await supabase
        .from('payment_sessions')
        .select('id, unique_code, owner_id, bidder_id, status, updated_at')
        .or(`owner_id.eq.${user.id},bidder_id.eq.${user.id}`)
        .in('status', ['funded', 'released', 'disputed'])
        .gte('updated_at', since)
        .order('updated_at', { ascending: false })
        .limit(10);

      (sessions ?? []).forEach(row =>
        addNotif(makeSessionNotif(row as Record<string, unknown>, user.id))
      );
    };

    loadRecent();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // ── Supabase Realtime subscriptions ──────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    // Channel 1: bids INSERT — hanya rows dimana owner_id = current user
    const bidChannel = supabase
      .channel(`notif-bids-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'bids',
          filter: `owner_id=eq.${user.id}`,
        },
        payload => addNotif(makeBidNotif(payload.new as Record<string, unknown>, user.id))
      )
      .subscribe();

    // Channel 2: payment_sessions UPDATE status
    const sessionChannel = supabase
      .channel(`notif-sessions-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'payment_sessions',
          // Supabase filter hanya support 1 kolom, kita filter di payload handler
        },
        payload => {
          const row = payload.new as Record<string, unknown>;
          const old = payload.old as Record<string, unknown>;
          // Hanya notify jika status berubah
          if (row.status !== old.status) {
            addNotif(makeSessionNotif(row, user.id));
          }
        }
      )
      .subscribe();

    // Channel 3: group_activities INSERT — semua aktivitas baru (community feed)
    const activityChannel = supabase
      .channel(`notif-activities-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_activities',
        },
        payload => addNotif(makeActivityNotif(payload.new as Record<string, unknown>))
      )
      .subscribe();

    return () => {
      supabase.removeChannel(bidChannel);
      supabase.removeChannel(sessionChannel);
      supabase.removeChannel(activityChannel);
    };
  }, [user?.id, addNotif]);

  return {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    clearAll,
  };
}
