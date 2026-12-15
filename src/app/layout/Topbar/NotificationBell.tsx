import { useLanguage } from '@/lib/i18n';
import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { APPROVAL_NOTIFICATION_BADGE } from '@/features/quotes/utils/approval-badge';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/features/notifications/hooks/use-notifications';
import type { Notification } from '@/features/notifications/services/notification.types';

/** Chuông thông báo: số chưa đọc; 10 mục mới nhất; bấm → tới màn xử lý và đánh dấu đã đọc. Không toast đẩy. */
export function NotificationBell() {
  const { t } = useLanguage();
  const { can } = usePermissions();
  const canView = can('quotes.view') || can('price_sheets.view') || can('rates.view');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data, unread, isError } = useNotifications(canView);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  if (!canView) return null;

  const openItem = (n: Notification) => {
    if (!n.read) markRead.mutate(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? `${t.topbar.notifications} (${unread})` : t.topbar.notifications}
        >
          <Bell strokeWidth={1.5} />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-on-primary">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-rule px-3 py-2">
          <span className="text-body font-semibold">Thông báo</span>
          <Button variant="ghost" size="xs" disabled={!unread} onClick={() => markAll.mutate()}>
            <CheckCheck aria-hidden /> Đánh dấu đã đọc hết
          </Button>
        </div>
        {isError ? (
          <p className="px-3 py-6 text-center text-caption text-danger">
            Không tải được thông báo — thử lại.
          </p>
        ) : data && data.length > 0 ? (
          <ScrollArea className="max-h-96">
            <ul>
              {data.slice(0, 10).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openItem(n)}
                    className={cn(
                      'flex w-full flex-col items-start gap-0.5 border-b border-rule px-3 py-2 text-left hover:bg-sheet-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                      !n.read && 'bg-primary-wash',
                    )}
                  >
                    {APPROVAL_NOTIFICATION_BADGE[n.kind] && (
                      <Badge variant={APPROVAL_NOTIFICATION_BADGE[n.kind]!.variant}>
                        {APPROVAL_NOTIFICATION_BADGE[n.kind]!.label}
                      </Badge>
                    )}
                    <span className={cn('text-table', !n.read && 'font-semibold')}>{n.title}</span>
                    <span className="text-caption text-ink-3">{formatDateTime(n.at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        ) : (
          <p className="px-3 py-6 text-center text-caption text-ink-3">Chưa có thông báo nào.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
