import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const useUnreadMessages = () => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    fetchUnreadCount();
    setupRealtimeSubscription();
    
    // Refresh count every 5 seconds to ensure accuracy
    const interval = setInterval(fetchUnreadCount, 5000);
    
    return () => {
      clearInterval(interval);
    };
  }, [user]);

  const fetchUnreadCount = async () => {
    if (!user) return;

    try {
      console.log('Fetching unread count for user:', user.id);
      
      // Get all sessions where the user is involved
      const { data: sessions, error: sessionsError } = await supabase
        .from('study_sessions')
        .select('id')
        .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`);

      if (sessionsError) throw sessionsError;

      if (!sessions || sessions.length === 0) {
        console.log('No sessions found');
        setUnreadCount(0);
        setLoading(false);
        return;
      }

      const sessionIds = sessions.map(s => s.id);
      console.log('Session IDs:', sessionIds);

      // Count unread messages in these sessions (not sent by the current user)
      const { count, error: countError } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .in('session_id', sessionIds)
        .neq('sender_id', user.id)
        .is('read_at', null);

      if (countError) throw countError;

      console.log('Unread count:', count);
      setUnreadCount(count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user) return;

    const channel = supabase
      .channel('unread-messages-' + user.id)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          console.log('Message change detected:', payload);
          // Refresh count whenever any message changes
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const markAllAsRead = async (sessionId: string) => {
    if (!user) return;

    try {
      console.log('Marking all messages as read for session:', sessionId);
      
      const { data, error } = await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('session_id', sessionId)
        .neq('sender_id', user.id)
        .is('read_at', null)
        .select('id, content');

      if (error) {
        console.error('Error marking messages as read:', error);
        throw error;
      }

      console.log('Successfully marked messages as read:', data);
      
      // Immediately refresh the count
      await fetchUnreadCount();
      
    } catch (error) {
      console.error('Error in markAllAsRead:', error);
    }
  };

  return {
    unreadCount,
    loading,
    markAllAsRead,
    refreshCount: fetchUnreadCount
  };
};