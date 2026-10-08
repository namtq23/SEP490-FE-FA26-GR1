import { now } from '@/lib/clock';
import { departmentOfServiceType } from '@/lib/labels';
import type { Id, ServiceType } from '@/types/common';
import type { AuditLog } from '@/features/admin/services/audit.types';
import type { Notification } from '@/features/notifications/services/notification.types';
import type { MockDb } from './db.types';
import { newId } from './mock-utils';

/** Hiệu ứng phụ dùng chung của mock: ghi nhật ký, gửi thông báo chuông. */

export function logAudit(db: MockDb, entry: Omit<AuditLog, 'id' | 'at'>): void {
  db.auditLogs.unshift({ id: newId('al'), at: now(), ...entry });
}

export function notify(
  db: MockDb,
  recipientIds: Id[],
  payload: Omit<Notification, 'id' | 'recipientId' | 'at' | 'read'>,
): void {
  const at = now();
  for (const recipientId of new Set(recipientIds)) {
    if (recipientId === payload.actorId) continue;
    db.notifications.unshift({ id: newId('nt'), recipientId, at, read: false, ...payload });
  }
}

/** Người duyệt bảng giá: Quản lý của bộ phận phụ trách loại dịch vụ + Tổng quản. */
export function approverIds(db: MockDb, serviceType: ServiceType): Id[] {
  const dept = departmentOfServiceType(serviceType);
  return db.users
    .filter((u) => u.status === 'active')
    .filter((u) => u.role === 'department_head' || (u.role === 'manager' && u.department === dept))
    .map((u) => u.id);
}

export function userIdsByRole(db: MockDb, role: MockDb['users'][number]['role']): Id[] {
  return db.users.filter((u) => u.role === role && u.status === 'active').map((u) => u.id);
}

export function userName(db: MockDb, id: Id | undefined): string {
  if (!id) return '';
  if (id === 'system') return 'Hệ thống';
  return db.users.find((u) => u.id === id)?.shortName ?? '';
}
