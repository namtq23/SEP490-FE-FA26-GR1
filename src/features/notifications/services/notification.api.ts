import { httpClient } from '@/lib/http-client';
import type { NotificationService } from './notification.service';
import type { Notification } from './notification.types';

export const notificationApi: NotificationService = {
  list: async () => {
    const page = await httpClient.get<{ data: Notification[] }>('/notifications', { pageSize: 50 });
    return page.data;
  },
  markRead: (id) => httpClient.post(`/notifications/${id}/read`),
  markAllRead: () => httpClient.post('/notifications/read-all'),
};
