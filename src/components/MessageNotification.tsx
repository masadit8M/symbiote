import { Mail, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const MessageNotification = () => {
  const { unreadCount, loading, refreshCount } = useUnreadMessages();
  const { user } = useAuth();
  const { toast } = useToast();

  const handleMarkAllRead = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('🔴 STARTING MARK ALL READ');
      console.log('User ID:', user.id);

      // Direct database update - mark ALL unread messages as read
      const { data, error } = await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .neq('sender_id', user.id)
        .is('read_at', null)
        .select('id, content');

      if (error) {
        console.error('❌ Database error:', error);
        toast({
          title: "Error",
          description: "Failed to mark messages as read",
          variant: "destructive",
        });
        return;
      }

      console.log('✅ Updated messages:', data);
      
      toast({
        title: "Success",
        description: `Marked ${data?.length || 0} messages as read`,
      });

      // Refresh the count
      await refreshCount();

    } catch (error) {
      console.error('❌ Function error:', error);
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      });
    }
  };

  if (loading || unreadCount === 0) {
    return (
      <div className="relative">
        <Mail className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div className="relative flex items-center space-x-1">
      <div className="relative">
        <Mail className="h-5 w-5" />
        <Badge 
          variant="destructive" 
          className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs font-bold min-w-[20px] rounded-full"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={handleMarkAllRead}
        className="h-7 px-2 text-xs"
        title="Mark all messages as read"
      >
        <Check className="h-3 w-3 mr-1" />
        Read All
      </Button>
    </div>
  );
};

export default MessageNotification;