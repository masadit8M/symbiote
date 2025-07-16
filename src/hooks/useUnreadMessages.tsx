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
      console.log('=== CLEARING ALL NOTIFICATIONS ===');
      console.log('Current user ID:', user.id);
      
      // First, let's see what unread messages exist
      const { data: unreadMessages, error: fetchError } = await supabase
        .from('messages')
        .select('id, content, sender_id, session_id, read_at')
        .neq('sender_id', user.id)
        .is('read_at', null);

      if (fetchError) {
        console.error('Error fetching unread messages:', fetchError);
        return;
      }

      console.log('Found unread messages:', unreadMessages);

      if (!unreadMessages || unreadMessages.length === 0) {
        console.log('No unread messages found');
        setUnreadCount(0);
        return;
      }

      // Get the IDs of messages to update
      const messageIds = unreadMessages.map(msg => msg.id);
      console.log('Message IDs to mark as read:', messageIds);

      // Update all these messages directly by ID
      const { data: updatedMessages, error: updateError } = await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .in('id', messageIds)
        .select('id, content, sender_id');

      if (updateError) {
        console.error('Error updating messages:', updateError);
        return;
      }

      console.log('Successfully updated messages:', updatedMessages);
      
      // Immediately set count to 0
      setUnreadCount(0);
      
      // Verify with a fresh count
      setTimeout(() => {
        console.log('Refreshing count after update...');
        fetchUnreadCount();
      }, 1000);
      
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