import type { Department, Id, ISODateTime, Role } from '@/types/common';

export type UserStatus = 'active' | 'locked' | 'inactive';

export interface User {
  id: Id;
  /** Tên đầy đủ, vd "Phạm Ngọc Lan". */
  name: string;
  /** Tên gọi ngắn trong câu chữ, vd "Lan". */
  shortName: string;
  email: string;
  role: Role;
  /** Bộ phận (Nhân viên giá, Quản lý); null với vai trò toàn công ty. */
  department: Department | null;
  /** Mô tả phạm vi, vd "Sale thị trường Đông Á". */
  title?: string;
  status: UserStatus;
  /** Có thẻ riêng ở trang đăng nhập (5 vai trò). */
  isDemoPrimary: boolean;
  createdAt: ISODateTime;
  /** Mã nhân viên, vd "NV014" (mono). Bỏ trống ở dữ liệu cũ → Quản trị điền khi đọc. */
  employeeCode?: string;
  /** Lần đăng nhập gần nhất. */
  lastLoginAt?: ISODateTime;
}

export type UserInput = Omit<User, 'id' | 'createdAt' | 'employeeCode' | 'lastLoginAt'>;

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: 'Hoạt động',
  locked: 'Bị khoá',
  inactive: 'Ngưng hoạt động',
};

export const LAST_ADMIN_MESSAGE = 'Không khoá được quản trị viên cuối cùng';
export const LAST_ADMIN_ROLE_MESSAGE = 'Không đổi vai trò được: đây là quản trị viên cuối cùng';
