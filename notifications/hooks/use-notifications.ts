import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../services/notification.service';

export const notificationKeys = { all: ['notifications'] as const };

export function useNotifications() {
  const query = useQuery({
    queryKey: notificationKeys.all,
    queryFn: notificationService.list,
    refetchInterval: 60_000,
  });
  const unread = query.data?.filter((n) => !n.read).length ?? 0;
  return { ...query, unread };
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationService.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
