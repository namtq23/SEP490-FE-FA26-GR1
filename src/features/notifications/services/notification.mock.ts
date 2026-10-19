import { getSessionUserId } from '@/lib/session';
import { respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { NotificationService } from './notification.service';

export const notificationMock: NotificationService = {
  list: () =>
    respond(() =>
      mockStore.read((db) =>
        db.notifications
          .filter((n) => n.recipientId === getSessionUserId())
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 50),
      ),
    ),
  markRead: (id) =>
    respond(() =>
      mockStore.write(['notifications'], (db) => {
        const n = db.notifications.find((x) => x.id === id);
        if (n) n.read = true;
      }),
    ),
  markAllRead: () =>
    respond(() =>
      mockStore.write(['notifications'], (db) => {
        const me = getSessionUserId();
        db.notifications.filter((n) => n.recipientId === me).forEach((n) => (n.read = true));
      }),
    ),
};
