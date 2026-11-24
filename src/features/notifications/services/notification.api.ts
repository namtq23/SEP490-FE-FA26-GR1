import { httpClient } from '@/lib/http-client';
import type { NotificationService } from './notification.service';
import type { Notification } from './notification.types';

export const notificationApi: NotificationService = {
  list: async () => {
    const page = await httpClient.get<{ data: Notification[] }>('/notifications', { pageSize: 50 });
    // BE trỏ báo giá về /quotations/:id; route FE là /quotes/:id.
    return page.data.map((n) => ({ ...n, link: n.link?.replace(/^\/quotations\//, '/quotes/') ?? null }));
  },
  markRead: (id) => httpClient.post(`/notifications/${id}/read`),
  markAllRead: () => httpClient.post('/notifications/read-all'),
};
