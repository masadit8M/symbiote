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
      // Count unread private messages for the current user
      const { count, error } = await supabase
        .from('private_messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .is('read_at', null);
      if (error) {
        console.error('Count error:', error);
        throw error;
      }
      setUnreadCount(count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Mark all messages from a specific partner as read
  const markAllAsReadWithPartner = async (partnerId: string) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('private_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('sender_id', partnerId)
        .eq('receiver_id', user.id)
        .is('read_at', null);
      if (error) {
        console.error('Error marking messages as read:', error);
        return;
      }
      await fetchUnreadCount();
    } catch (error) {
      console.error('Error in markAllAsReadWithPartner:', error);
    }
  };

  // Mark all unread messages as read (for all partners)
  const clearAllNotifications = async () => {
    if (!user) return;
    try {
      const { data: updated, error: updateError } = await supabase
        .from('private_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('receiver_id', user.id)
        .is('read_at', null);
      if (updateError) {
        console.error('Error marking messages as read:', updateError);
        return;
      }
      setUnreadCount(0);
      fetchUnreadCount();
    } catch (error) {
      console.error('Error in clearAllNotifications:', error);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000);
    let channel: any = null;
    if (user) {
      // Subscribe to new private_messages for this user
      channel = supabase
        .channel('private_messages_unread')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'private_messages',
            filter: `receiver_id=eq.${user.id}`,
          },
          (payload) => {
            if (!payload.new.read_at) {
              fetchUnreadCount();
            }
          }
        )
        .subscribe();
    }
    return () => {
      clearInterval(interval);
      if (channel) supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    unreadCount,
    loading,
    markAllAsReadWithPartner,
    clearAllNotifications,
    refreshCount: fetchUnreadCount
  };
};