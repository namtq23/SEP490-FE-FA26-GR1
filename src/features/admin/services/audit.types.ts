import type { Id, ISODateTime } from '@/types/common';

/** Khu vực nhật ký (theo ma trận quyền + đối tượng nghiệp vụ). */
export type AuditArea =
  | 'users'
  | 'permissions'
  | 'catalog'
  | 'suppliers'
  | 'price_sheets'
  | 'rules'
  | 'shared_rules'
  | 'quotes'
  | 'surveys'
  | 'system';

/** Thay đổi một trường: "Phụ thu mặc định: 15% → 20%". */
export interface AuditChange {
  field: string;
  before?: string;
  after?: string;
}

/** Thành công (mặc định) hoặc Bị chặn (vd khoá quản trị viên cuối cùng). */
export type AuditResult = 'success' | 'blocked';

export interface AuditLog {
  id: Id;
  at: ISODateTime;
  actorId: Id;
  /** Họ tên người thực hiện do BE trả kèm (người đã xoá/không nằm trong danh sách vẫn hiện tên). */
  actorName?: string;
  area: AuditArea;
  /** Câu hành động, vd "đổi quyền Quản lý". */
  action: string;
  /** Đối tượng, vd "Danh mục nền". */
  target?: string;
  before?: string;
  after?: string;
  /** Thay đổi theo trường (cũ → mới). */
  changes?: AuditChange[];
  /** Bỏ trống = Thành công. */
  result?: AuditResult;
  /** Lý do bị chặn, vd "quản trị viên cuối cùng". */
  reason?: string;
}

export const AUDIT_AREA_LABELS: Record<AuditArea, string> = {
  users: 'Người dùng',
  permissions: 'Vai trò & quyền',
  catalog: 'Danh mục nền',
  suppliers: 'Nhà cung cấp',
  price_sheets: 'Bảng giá',
  rules: 'Quy tắc giá',
  shared_rules: 'Quy tắc dùng chung',
  quotes: 'Báo giá',
  surveys: 'Khảo sát',
  system: 'Hệ thống',
};
