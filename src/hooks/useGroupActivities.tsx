import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface GroupActivity {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: 'recreation' | 'study' | 'sports' | 'travel' | 'social';
  activity_date: string;
  join_deadline: string;
  location: string;
  max_participants: number;
  current_participants: number;
  fee: number;
  is_paid: boolean;
  status: 'open' | 'full' | 'closed' | 'completed';
  created_at: string;
  // Joined
  organizer_name?: string;
  organizer_avatar?: string | null;
  is_my_activity?: boolean;
  is_joined?: boolean;
  participant_status?: 'joined' | 'paid' | 'cancelled' | null;
}

interface CreateActivityParams {
  title: string;
  description: string;
  category: string;
  activity_date: Date;
  join_deadline: Date;
  location: string;
  max_participants: number;
  fee: number;
}

/**
 * Hook untuk CRUD group activities via Supabase.
 * Menggantikan localStorage di GroupActivities.tsx sepenuhnya.
 */
export function useGroupActivities() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activities, setActivities] = useState<GroupActivity[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Fetch ────────────────────────────────────────────────────────────────────
  const fetchActivities = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Ambil activities dengan join profiles (organizer) + participant status user saat ini
      const { data, error } = await supabase
        .from('group_activities')
        .select(`
          *,
          profiles!group_activities_user_id_fkey(full_name, avatar_url),
          group_activity_participants!left(status, user_id)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: GroupActivity[] = (data || []).map((row: any) => {
        // Cari apakah user saat ini sudah join
        const myParticipation = Array.isArray(row.group_activity_participants)
          ? row.group_activity_participants.find((p: any) => p.user_id === user.id)
          : null;

        return {
          id: row.id,
          user_id: row.user_id,
          title: row.title,
          description: row.description,
          category: row.category,
          activity_date: row.activity_date,
          join_deadline: row.join_deadline,
          location: row.location,
          max_participants: row.max_participants,
          current_participants: row.current_participants ?? 0,
          fee: row.fee ?? 0,
          is_paid: (row.fee ?? 0) > 0,
          status: row.status,
          created_at: row.created_at,
          organizer_name: row.profiles?.full_name ?? 'Pengguna',
          organizer_avatar: row.profiles?.avatar_url ?? null,
          is_my_activity: row.user_id === user.id,
          is_joined: !!myParticipation && myParticipation.status !== 'cancelled',
          participant_status: myParticipation?.status ?? null,
        };
      });

      setActivities(mapped);
    } catch (err) {
      console.error('[useGroupActivities] fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // ── Realtime subscription ────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('group_activities_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_activities' },
        () => fetchActivities()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_activity_participants' },
        () => fetchActivities()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchActivities]);

  // ── Create ───────────────────────────────────────────────────────────────────
  const createActivity = useCallback(
    async (params: CreateActivityParams) => {
      if (!user) throw new Error('Harus login untuk membuat aktivitas');

      const { data, error } = await supabase
        .from('group_activities')
        .insert({
          user_id: user.id,
          title: params.title,
          description: params.description,
          category: params.category,
          activity_date: params.activity_date.toISOString(),
          join_deadline: params.join_deadline.toISOString(),
          location: params.location,
          max_participants: params.max_participants,
          current_participants: 0,
          fee: params.fee,
          is_paid: params.fee > 0,
          status: 'open',
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: '✅ Aktivitas Dibuat',
        description: `"${params.title}" berhasil dibuat dan dapat dilihat oleh semua pengguna.`,
      });

      await fetchActivities();
      return data;
    },
    [user, fetchActivities, toast]
  );

  // ── Join activity ────────────────────────────────────────────────────────────
  const joinActivity = useCallback(
    async (activityId: string) => {
      if (!user) throw new Error('Harus login untuk bergabung');

      // Cek status saat ini
      const activity = activities.find((a) => a.id === activityId);
      if (!activity) throw new Error('Aktivitas tidak ditemukan');
      if (activity.status !== 'open') {
        toast({
          title: 'Tidak Dapat Bergabung',
          description: 'Aktivitas ini sudah penuh atau tutup.',
          variant: 'destructive',
        });
        return;
      }

      const { error } = await supabase
        .from('group_activity_participants')
        .upsert(
          { activity_id: activityId, user_id: user.id, status: 'joined' },
          { onConflict: 'activity_id,user_id' }
        );

      if (error) throw error;

      toast({ title: '🎉 Berhasil Bergabung', description: `Kamu bergabung ke "${activity.title}"` });
      await fetchActivities();
    },
    [user, activities, fetchActivities, toast]
  );

  // ── Leave activity ───────────────────────────────────────────────────────────
  const leaveActivity = useCallback(
    async (activityId: string) => {
      if (!user) throw new Error('Harus login');

      const { error } = await supabase
        .from('group_activity_participants')
        .update({ status: 'cancelled' })
        .eq('activity_id', activityId)
        .eq('user_id', user.id);

      if (error) throw error;

      const activity = activities.find((a) => a.id === activityId);
      toast({ title: 'Keluar dari Aktivitas', description: `Kamu keluar dari "${activity?.title ?? ''}"` });
      await fetchActivities();
    },
    [user, activities, fetchActivities, toast]
  );

  // ── Update status (oleh organizer) ──────────────────────────────────────────
  const updateStatus = useCallback(
    async (activityId: string, status: GroupActivity['status']) => {
      if (!user) throw new Error('Harus login');

      const { error } = await supabase
        .from('group_activities')
        .update({ status })
        .eq('id', activityId)
        .eq('user_id', user.id); // hanya organizer

      if (error) throw error;

      toast({ title: 'Status Diperbarui', description: `Aktivitas berubah ke status "${status}".` });
      await fetchActivities();
    },
    [user, fetchActivities, toast]
  );

  return {
    activities,
    loading,
    createActivity,
    joinActivity,
    leaveActivity,
    updateStatus,
    refetch: fetchActivities,
  };
}
