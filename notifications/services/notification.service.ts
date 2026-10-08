import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import type { Notification } from './notification.types';
import { notificationApi } from './notification.api';
import { notificationMock } from './notification.mock';

/** Chuông thông báo của người đang đăng nhập. */
export interface NotificationService {
  list(): Promise<Notification[]>;
  markRead(id: Id): Promise<void>;
  markAllRead(): Promise<void>;
}

export const notificationService: NotificationService = USE_MOCK ? notificationMock : notificationApi;
