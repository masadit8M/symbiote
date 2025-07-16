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
  }, [user]);

  const fetchUnreadCount = async () => {
    if (!user) return;

    try {
      // Get all sessions where the user is involved
      const { data: sessions, error: sessionsError } = await supabase
        .from('study_sessions')
        .select('id')
        .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`);

      if (sessionsError) throw sessionsError;

      if (!sessions || sessions.length === 0) {
        setUnreadCount(0);
        setLoading(false);
        return;
      }

      const sessionIds = sessions.map(s => s.id);

      // Count unread messages in these sessions (not sent by the current user)
      const { count, error: countError } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .in('session_id', sessionIds)
        .neq('sender_id', user.id)
        .is('read_at', null);

      if (countError) throw countError;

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
      .channel('unread-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const newMessage = payload.new as any;
          // If the message is not from the current user, increment count
          if (newMessage.sender_id !== user.id) {
            setUnreadCount(prev => prev + 1);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const updatedMessage = payload.new as any;
          const oldMessage = payload.old as any;
          
          // If a message was marked as read and it wasn't from the current user
          if (
            updatedMessage.sender_id !== user.id &&
            !oldMessage.read_at &&
            updatedMessage.read_at
          ) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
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
      console.log('Marking messages as read for session:', sessionId);
      
      const { data, error } = await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('session_id', sessionId)
        .neq('sender_id', user.id)
        .is('read_at', null)
        .select();

      if (error) {
        console.error('Error marking messages as read:', error);
        throw error;
      }

      console.log('Marked messages as read:', data);
      
      // Immediately update the count locally based on what we marked as read
      if (data && data.length > 0) {
        setUnreadCount(prev => Math.max(0, prev - data.length));
      }
      
      // Also refresh count from database as backup
      setTimeout(() => {
        fetchUnreadCount();
      }, 100);
      
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  return {
    unreadCount,
    loading,
    markAllAsRead,
    refreshCount: fetchUnreadCount
  };
};