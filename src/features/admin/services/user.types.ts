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

// Giữ lại employeeCode trong UserInput (cho phép truyền khi tạo mới)
export type UserInput = Omit<User, 'id' | 'createdAt' | 'lastLoginAt'>;

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: 'Hoạt động',
  locked: 'Bị khoá',
  inactive: 'Ngưng hoạt động',
};

export const LAST_ADMIN_MESSAGE = 'Không khoá được quản trị viên cuối cùng';
export const LAST_ADMIN_ROLE_MESSAGE = 'Không đổi vai trò được: đây là quản trị viên cuối cùng';
export const LAST_ADMIN_DELETE_MESSAGE = 'Không xoá được quản trị viên cuối cùng';

/** Phản hồi phân trang từ API danh sách người dùng. */
export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

/** Bộ lọc gọi API danh sách người dùng. Giá trị 'all' = không lọc theo trường đó. */
export interface UserListFilter {
  q?: string;
  dept?: string;
  role?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}
