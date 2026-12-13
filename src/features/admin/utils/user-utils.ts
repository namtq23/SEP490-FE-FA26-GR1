import { DEPARTMENT_LABELS, ROLE_LABELS } from '@/lib/labels';
import type { Role } from '@/types/common';
import { USER_STATUS_LABELS, type User } from '../services/user.types';
import type { DiffField } from './audit-diff';

/** Mã NV của dữ liệu mẫu (seed chưa có trường này). */
const SEED_EMPLOYEE_CODES: Record<string, string> = {
  'u-tuan': 'BBK-0001',
  'u-quan': 'BBK-0002',
  'u-minh': 'BBK-0014',
  'u-hung': 'BBK-0015',
  'u-hang': 'BBK-0018',
  'u-lan': 'BBK-0021',
  'u-khoa': 'BBK-0024',
  'u-duc': 'BBK-0027',
  'u-mai': 'BBK-0029',
  'u-thuha': 'BBK-0033',
  'u-linh': 'BBK-0034',
  'u-bao': 'BBK-0035',
  'u-vy': 'BBK-0038',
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

/** Mã NV theo quy tắc BBK-0001 (khớp BE `employee-code.ts`): lớn nhất hiện có + 1, bỏ qua mã sai mẫu. */
export function nextEmployeeCode(users: User[]): string {
  const max = withAdminFields(users)
    .map((u) => Number(/^BBK-(\d+)$/.exec(u.employeeCode ?? '')?.[1] ?? 0))
    .reduce((a, b) => Math.max(a, b), 0);
  return `BBK-${String(max + 1).padStart(4, '0')}`;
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
  sales_head: 'Thị trường (Sale)',
  admin: 'Hệ thống',
  seller: 'Kinh doanh',
  manager: '—',
  staff: '—',
};

/** Vai trò để hiển thị: người chưa có vai trò chuẩn ghi rõ thay vì để trống (issue #40). */
export function roleText(user: Pick<User, 'role' | 'roleAssigned'>): string {
  return user.roleAssigned === false ? 'Chưa có vai trò' : ROLE_LABELS[user.role];
}

/** Bộ phận để hiển thị: vai trò theo bộ phận (hoặc chưa có vai trò) mà chưa xếp → "Chưa xếp bộ phận". */
export function departmentText(user: Pick<User, 'department' | 'role' | 'roleAssigned'>): string {
  if (user.department) return DEPARTMENT_LABELS[user.department];
  if (user.roleAssigned === false || user.role === 'staff' || user.role === 'manager')
    return 'Chưa xếp bộ phận';
  return ROLE_UNIT[user.role];
}

/** Ô trống có nghĩa (chưa có vai trò / chưa xếp bộ phận) → chữ mờ để không bị tưởng là lỗi tải. */
export const isPlaceholderText = (text: string) => text === 'Chưa có vai trò' || text === 'Chưa xếp bộ phận';

export const USER_FIELDS: DiffField<User>[] = [
  { label: 'Họ tên', get: (u) => u.name },
  { label: 'Email', get: (u) => u.email },
  { label: 'Vai trò', get: (u) => roleText(u) },
  { label: 'Bộ phận', get: (u) => departmentText(u) },
  { label: 'Phạm vi', get: (u) => u.title },
  { label: 'Trạng thái', get: (u) => USER_STATUS_LABELS[u.status] },
];
