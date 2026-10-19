import { DEPARTMENT_LABELS, ROLE_LABELS } from '@/lib/labels';
import type { Role } from '@/types/common';
import { USER_STATUS_LABELS, type User } from '../services/user.types';
import type { DiffField } from './audit-diff';

/** Mã NV của dữ liệu mẫu (seed chưa có trường này). */
const SEED_EMPLOYEE_CODES: Record<string, string> = {
  'u-tuan': 'NV001',
  'u-quan': 'NV002',
  'u-minh': 'NV014',
  'u-hung': 'NV015',
  'u-hang': 'NV018',
  'u-lan': 'NV021',
  'u-khoa': 'NV024',
  'u-duc': 'NV027',
  'u-mai': 'NV029',
  'u-thuha': 'NV033',
  'u-linh': 'NV034',
  'u-bao': 'NV035',
  'u-vy': 'NV038',
};

/** Lần đăng nhập gần nhất của dữ liệu mẫu (giờ Việt Nam lưu dạng UTC). */
const SEED_LAST_LOGIN: Record<string, string> = {
  'u-tuan': '2026-10-06T01:12:00.000Z',
  'u-quan': '2026-10-06T08:48:00.000Z',
  'u-minh': '2026-10-06T01:40:00.000Z',
  'u-hung': '2026-10-05T02:05:00.000Z',
  'u-hang': '2026-10-02T03:30:00.000Z',
  'u-lan': '2026-10-06T01:25:00.000Z',
  'u-khoa': '2026-07-14T10:05:00.000Z',
  'u-duc': '2026-10-05T10:20:00.000Z',
  'u-mai': '2026-10-01T02:15:00.000Z',
  'u-thuha': '2026-10-06T02:02:00.000Z',
  'u-linh': '2026-10-05T09:10:00.000Z',
  'u-bao': '2026-08-30T10:45:00.000Z',
  'u-vy': '2026-10-03T04:00:00.000Z',
};

/** Điền mã NV và lần đăng nhập gần nhất còn thiếu (dữ liệu mẫu cũ). */
export function withAdminFields(users: User[]): User[] {
  return users.map((u) => ({
    ...u,
    employeeCode: u.employeeCode ?? SEED_EMPLOYEE_CODES[u.id],
    lastLoginAt: u.lastLoginAt ?? SEED_LAST_LOGIN[u.id],
  }));
}

/** Mã NV mới: lớn nhất hiện có + 1. */
export function nextEmployeeCode(users: User[]): string {
  const max = withAdminFields(users)
    .map((u) => Number(u.employeeCode?.replace(/\D/g, '') ?? 0))
    .reduce((a, b) => Math.max(a, b), 0);
  return `NV${String(max + 1).padStart(3, '0')}`;
}

export function activeAdmins(users: User[]): User[] {
  return users.filter((u) => u.role === 'admin' && u.status === 'active');
}

/** Người này là quản trị viên Hoạt động cuối cùng (không khoá/ngưng/đổi vai trò được). */
export function isLastActiveAdmin(user: Pick<User, 'id' | 'role' | 'status'>, users: User[]): boolean {
  const admins = activeAdmins(users);
  return user.role === 'admin' && user.status === 'active' && admins.length <= 1 && admins[0]?.id === user.id;
}

/** Bộ phận hiển thị: bộ phận giá, hoặc khối theo vai trò toàn công ty. */
const ROLE_UNIT: Record<Role, string> = {
  department_head: 'Ban giám đốc',
  admin: 'Hệ thống',
  seller: 'Kinh doanh',
  manager: '—',
  staff: '—',
};

export function departmentText(user: Pick<User, 'department' | 'role'>): string {
  return user.department ? DEPARTMENT_LABELS[user.department] : ROLE_UNIT[user.role];
}

export const USER_FIELDS: DiffField<User>[] = [
  { label: 'Họ tên', get: (u) => u.name },
  { label: 'Email', get: (u) => u.email },
  { label: 'Vai trò', get: (u) => ROLE_LABELS[u.role] },
  { label: 'Bộ phận', get: (u) => departmentText(u) },
  { label: 'Phạm vi', get: (u) => u.title },
  { label: 'Trạng thái', get: (u) => USER_STATUS_LABELS[u.status] },
];
