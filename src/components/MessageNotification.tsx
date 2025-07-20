import { Mail, Check, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const MessageNotification = () => {
  const { unreadCount, loading, clearAllNotifications, refreshCount } = useUnreadMessages();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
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
    if (refreshCount) {
      refreshCount();
    }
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative flex items-center gap-2 p-2">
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
          <span className="text-sm font-medium">Messages</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="p-3 border-b">
          <p className="text-sm text-muted-foreground">
            Check your conversations and study session requests
          </p>
        </div>
        <DropdownMenuItem onClick={handleMarkAllRead}>
          <Check className="h-4 w-4 mr-2" />
          Read All
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/messages')}>
          <Mail className="h-4 w-4 mr-2" />
          View Messages
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default MessageNotification;