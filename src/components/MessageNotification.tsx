/**
 * MessageNotification.tsx
 *
 * Phase 8: Rewrite dari localStorage + polling 2 detik
 *          → Supabase Realtime via useRealtimeNotifications hook.
 *
 * Perubahan utama:
 *  - Tidak ada lagi setInterval polling
 *  - Tidak ada lagi localStorage.getItem('bidMessages')
 *  - Data real-time dari Supabase (bids, payment_sessions, group_activities)
 *  - Tombol debug/demo dihapus dari production UI
 */
import { Bell, Check, Inbox } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNavigate } from 'react-router-dom';
import { useRealtimeNotifications, AppNotification, NotifType } from '@/hooks/useRealtimeNotifications';

// ─────────────────────────────────────────────────────────────────────────────
// Icon & color mapping per notification type
// ─────────────────────────────────────────────────────────────────────────────

const TYPE_DOT: Record<NotifType, string> = {
  bid_received:      'bg-blue-500',
  bid_accepted:      'bg-green-500',
  bid_rejected:      'bg-red-500',
  payment_funded:    'bg-amber-500',
  payment_released:  'bg-emerald-500',
  payment_disputed:  'bg-red-600',
  activity_new:      'bg-purple-500',
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: single notification row
// ─────────────────────────────────────────────────────────────────────────────

function NotifRow({
  notif,
  onClick,
}: {
  notif: AppNotification;
  onClick: (n: AppNotification) => void;
}) {
  const dotColor = TYPE_DOT[notif.type] ?? 'bg-gray-400';
  const timeStr  = new Date(notif.createdAt).toLocaleString('id-ID', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <div
      className={`p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted/60 ${
        notif.read ? 'bg-background' : 'bg-blue-50 border-blue-200'
      }`}
      onClick={() => onClick(notif)}
    >
      <div className="flex items-start gap-2">
        <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-tight">{notif.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-snug line-clamp-2">
            {notif.body}
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1">{timeStr}</p>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

const MessageNotification = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead, clearAll } =
    useRealtimeNotifications();

  const handleClick = (notif: AppNotification) => {
    markRead(notif.id);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          id="notification-bell-btn"
          variant="ghost"
          size="sm"
          className="relative"
          aria-label="Notifikasi"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0" id="notification-panel">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Notifikasi</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-auto py-1 px-2"
              onClick={markAllRead}
            >
              <Check className="h-3 w-3 mr-1" />
              Tandai Semua Dibaca
            </Button>
          )}
        </div>

        {/* List */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-1.5">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Inbox className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Tidak ada notifikasi</p>
              <p className="text-xs mt-1 opacity-70">
                Bid, pembayaran, dan aktivitas baru akan muncul di sini secara real-time.
              </p>
            </div>
          ) : (
            notifications.map(n => (
              <NotifRow key={n.id} notif={n} onClick={handleClick} />
            ))
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <div className="px-3 py-2">
              <Button
                id="clear-notifications-btn"
                variant="ghost"
                size="sm"
                className="w-full text-xs text-muted-foreground hover:text-foreground"
                onClick={clearAll}
              >
                Hapus Semua Notifikasi
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default MessageNotification;