import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const useUnreadMessages = () => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchUnreadCount = async () => {
    if (!user) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    try {
      // Get all sessions where the user is involved
      const { data: sessions, error: sessionsError } = await supabase
        .from('study_sessions')
        .select('id')
        .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`);

      if (sessionsError) {
        console.error('Sessions error:', sessionsError);
        throw sessionsError;
      }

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

      if (countError) {
        console.error('Count error:', countError);
        throw countError;
      }

      setUnreadCount(count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  const markAllAsRead = async (sessionId: string) => {
    if (!user) return;

    try {
      // Update all unread messages in this session that are not from the current user
      const { error } = await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('session_id', sessionId)
        .neq('sender_id', user.id)
        .is('read_at', null);

      if (error) {
        console.error('Error marking messages as read:', error);
        return;
      }

      // Immediately refresh the count
      await fetchUnreadCount();
    } catch (error) {
      console.error('Error in markAllAsRead:', error);
    }
  };

  const clearAllNotifications = async () => {
    if (!user) return;

    try {
      console.log('Clearing all notifications for user:', user.id);
      
      // Get all sessions where the user is involved
      const { data: sessions } = await supabase
        .from('study_sessions')
        .select('id')
        .or(`requester_id.eq.${user.id},helper_id.eq.${user.id}`);

      if (sessions && sessions.length > 0) {
        const sessionIds = sessions.map(s => s.id);
        console.log('Found sessions:', sessionIds);

        // Mark ALL unread messages as read
        const { data, error } = await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .in('session_id', sessionIds)
          .neq('sender_id', user.id)
          .is('read_at', null)
          .select('id');

        if (error) {
          console.error('Error clearing notifications:', error);
          return;
        }

        console.log('Marked messages as read:', data);
        
        // Immediately set count to 0 and then refresh from database
        setUnreadCount(0);
        
        // Double-check with database refresh
        setTimeout(() => {
          fetchUnreadCount();
        }, 500);
      }
    } catch (error) {
      console.error('Error in clearAllNotifications:', error);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    
    // Set up a simple interval to refresh every 10 seconds
    const interval = setInterval(fetchUnreadCount, 10000);
    
    return () => clearInterval(interval);
  }, [user]);

  return {
    unreadCount,
    loading,
    markAllAsRead,
    clearAllNotifications,
    refreshCount: fetchUnreadCount
  };
};