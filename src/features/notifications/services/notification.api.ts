import { httpClient } from '@/lib/http-client';
import type { NotificationService } from './notification.service';

export const notificationApi: NotificationService = {
  list: () => httpClient.get('/notifications'),
  markRead: (id) => httpClient.post(`/notifications/${id}/read`),
  markAllRead: () => httpClient.post('/notifications/read-all'),
};
