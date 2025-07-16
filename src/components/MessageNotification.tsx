import { Mail, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const MessageNotification = () => {
  const { unreadCount, loading, clearAllNotifications, refreshCount } = useUnreadMessages();
  const { user } = useAuth();
  const { toast } = useToast();
  const [forceHideBadge, setForceHideBadge] = useState(false);

  // If new messages arrive, show the badge again
  useEffect(() => {
    if (unreadCount > 0) {
      setForceHideBadge(false);
    }
  }, [unreadCount]);

  const handleMarkAllRead = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      return;
    }

    console.log('Current user id:', user.id);
    const { data: sampleMessages } = await supabase
      .from('messages')
      .select('id, sender_id, read_at')
      .limit(5);
    console.log('Sample messages:', sampleMessages);

    const { data: updated, error: updateError } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .neq('sender_id', user.id)
      .is('read_at', null)
      .select(); // This makes Supabase return the updated rows!
    console.log('Updated messages:', updated, 'Error:', updateError);

    setForceHideBadge(true); // Hide badge immediately
    refreshCount && refreshCount();
    toast({
      title: "Success",
      description: "All messages marked as read",
    });
  };

  if (loading) {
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
        {unreadCount > 0 && !forceHideBadge && (
          <Badge
            variant="destructive"
            className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs font-bold min-w-[20px] rounded-full"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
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