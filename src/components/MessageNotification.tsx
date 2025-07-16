import { Mail, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { useToast } from "@/hooks/use-toast";

const MessageNotification = () => {
  const { unreadCount, loading, clearAllNotifications } = useUnreadMessages();
  const { toast } = useToast();

  const handleMarkAllRead = async () => {
    await clearAllNotifications();
    toast({
      title: "Messages marked as read",
      description: "All unread messages have been marked as read",
    });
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