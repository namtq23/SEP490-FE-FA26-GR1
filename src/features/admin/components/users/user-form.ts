import { z } from 'zod';
import type { Role } from '@/types/common';
import {
  LAST_ADMIN_MESSAGE,
  LAST_ADMIN_ROLE_MESSAGE,
  type User,
  type UserInput,
} from '../../services/user.types';
import { isLastActiveAdmin } from '../../utils/user-utils';

const SCOPED: Role[] = ['staff', 'manager'];

/**
 * Form người dùng. Nhân viên giá/Quản lý bắt buộc có bộ phận. Quản trị viên Hoạt động cuối cùng:
 * không đổi vai trò, không khoá/ngưng (lỗi hiện ngay dưới trường).
 */
export function userSchema(users: User[], editing?: User) {
  const lastAdmin = editing ? isLastActiveAdmin(editing, users) : false;
  return z
    .object({
      name: z.string().trim().min(1, 'Nhập họ tên').max(80, 'Họ tên tối đa 80 ký tự'),
      shortName: z.string().trim().min(1, 'Nhập tên gọi').max(30, 'Tên gọi tối đa 30 ký tự'),
      email: z.string().trim().toLowerCase().pipe(z.email('Email chưa đúng định dạng')),
      role: z.enum(['department_head', 'manager', 'staff', 'seller', 'admin']),
      department: z.enum([
        'accommodation',
        'restaurant_attraction',
        'vehicle_visa',
        'sales',
        'executive',
        '',
      ]),
      title: z.string().trim().max(80, 'Tối đa 80 ký tự'),
      status: z.enum(['active', 'locked', 'inactive']),
    })
    .superRefine((v, ctx) => {
      if (SCOPED.includes(v.role) && !v.department) {
        ctx.addIssue({
          code: 'custom',
          path: ['department'],
          message: 'Chọn bộ phận cho Nhân viên giá/Quản lý',
        });
      }
      if (users.some((u) => u.id !== editing?.id && u.email.toLowerCase() === v.email)) {
        ctx.addIssue({ code: 'custom', path: ['email'], message: `Email ${v.email} đã được dùng` });
      }
      if (lastAdmin && v.role !== 'admin') {
        ctx.addIssue({ code: 'custom', path: ['role'], message: LAST_ADMIN_ROLE_MESSAGE });
      }
      if (lastAdmin && v.status !== 'active') {
        ctx.addIssue({ code: 'custom', path: ['status'], message: LAST_ADMIN_MESSAGE });
      }
    });
}

export type UserFormValues = z.input<ReturnType<typeof userSchema>>;
export type UserFormOutput = z.output<ReturnType<typeof userSchema>>;

export function userFormValues(u?: User): UserFormValues {
  return {
    name: u?.name ?? '',
    shortName: u?.shortName ?? '',
    email: u?.email ?? '',
    role: u?.role ?? 'staff',
    department: u?.department ?? '',
    title: u?.title ?? '',
    status: u?.status ?? 'active',
  };
}

export function toUserInput(v: UserFormOutput, u?: User): UserInput {
  return {
    name: v.name,
    shortName: v.shortName,
    email: v.email,
    role: v.role,
    department: SCOPED.includes(v.role) && v.department ? v.department : null,
    title: v.title || undefined,
    status: v.status,
    isDemoPrimary: u?.isDemoPrimary ?? false,
  };
}

/**
 * Khi sửa: chỉ gửi các trường thực sự đổi. Tránh ghi đè vai trò/bộ phận phụ của tài khoản
 * đa vai trò (vd QT-ADMIN có cả QUAN_TRI lẫn SALE) khi chỉ đổi tên/trạng thái.
 * Bộ phận chỉ do FE quản lý cho Nhân viên giá/Quản lý; vai trò khác giữ nguyên ở BE.
 */
export function toUserPatch(v: UserFormOutput, u: User): Partial<UserInput> {
  const patch: Partial<UserInput> = {};
  if (v.name !== u.name) patch.name = v.name;
  if (v.email !== u.email) patch.email = v.email;
  if (v.role !== u.role) patch.role = v.role;
  if (SCOPED.includes(v.role)) {
    const department = v.department || null;
    if (department !== u.department) patch.department = department;
  }
  if (v.status !== u.status) patch.status = v.status;
  return patch;
}
