import type { Department, Role } from '@/types/common';

/** Mật khẩu chung của tài khoản dev BE (db/seed). Chỉ dùng cho máy dev. */
export const DEV_PASSWORD = 'Dev@123456';

const STAFF_BY_DEPARTMENT: Partial<Record<Department, { manager: string; staff: string }>> = {
  accommodation: { manager: 'QL-LT', staff: 'NV-LT' },
  vehicle_visa: { manager: 'QL-XV', staff: 'NV-XV' },
  restaurant_attraction: { manager: 'QL-NH', staff: 'NV-NH' },
};

/**
 * Thẻ "Tài khoản demo nhanh" (người dùng mock) → mã nhân viên dev có thật ở BE cùng vai trò và bộ phận
 * (db/seed/01_dev_users.sql, 02_dev_department_users.sql). Không có tài khoản tương ứng → null.
 */
export function devLoginFor(user: {
  id?: string;
  role: Role;
  department?: Department | null;
}): string | null {
  switch (user.role) {
    case 'admin':
      return 'QT-ADMIN';
    case 'department_head':
      return 'TQ-01';
    case 'sales_head':
      return 'TBPS-01';
    case 'seller':
      if (user.id === 'u-linh') return 'SALE-02';
      if (user.id === 'u-vy') return null;
      return 'SALE-01';
    case 'manager':
    case 'staff':
      return (user.department && STAFF_BY_DEPARTMENT[user.department]?.[user.role]) ?? null;
    default:
      return null;
  }
}
