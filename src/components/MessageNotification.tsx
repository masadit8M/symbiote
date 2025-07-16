import { Mail, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

const MessageNotification = () => {
  const { unreadCount, loading, clearAllNotifications } = useUnreadMessages();

  if (loading || unreadCount === 0) {
    return (
      <div className="relative">
        <Mail className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div className="relative flex items-center space-x-2">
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
        variant="ghost"
        onClick={clearAllNotifications}
        className="h-6 w-6 p-0"
        title="Mark all as read"
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
};

export default MessageNotification;