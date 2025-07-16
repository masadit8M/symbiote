import { Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

const MessageNotification = () => {
  const { unreadCount, loading } = useUnreadMessages();

  if (loading || unreadCount === 0) {
    return (
      <div className="relative">
        <Mail className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div className="relative">
      <Mail className="h-5 w-5" />
      <Badge 
        variant="destructive" 
        className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs font-bold min-w-[20px] rounded-full"
      >
        {unreadCount > 99 ? '99+' : unreadCount}
      </Badge>
    </div>
  );
};

export default MessageNotification;