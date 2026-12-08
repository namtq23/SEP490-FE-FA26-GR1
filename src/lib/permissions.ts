import type { Department, Id, Role, ServiceType } from '@/types/common';
import { DEPARTMENT_SERVICE_TYPES } from './labels';
import {
  DEFAULT_PERMISSION_MATRIX,
  type PermissionArea,
  type PermissionLevel,
  type PermissionMatrix,
} from './permission-matrix';

/**
 * MỘT nguồn quyền duy nhất cho menu, route, nút và phím tắt (EXPERIENCE › Permission-aware UI).
 * `can(user, permission, ctx)` đọc ma trận (mặc định hoặc bản đang lưu trong kho mock).
 */

export type Permission =
  | 'my_work.view'
  | 'suppliers.view'
  | 'suppliers.edit'
  | 'surveys.view'
  | 'surveys.edit'
  | 'surveys.review'
  | 'price_sheets.view'
  | 'price_sheets.edit'
  | 'approvals.view'
  | 'approvals.approve'
  | 'rates.view'
  | 'quotes.view'
  | 'quotes.view_all'
  | 'quotes.edit'
  | 'tours.moderate'
  | 'rules.view'
  | 'rules.edit'
  | 'shared_rules.view'
  | 'shared_rules.propose'
  | 'shared_rules.approve'
  | 'reports.view'
  | 'reports.view_all'
  | 'catalog.view'
  | 'catalog.edit'
  | 'admin.view'
  | 'admin.edit'
  | 'audit.view';

/** Người dùng tối thiểu để xét quyền. */
export interface PermissionSubject {
  id: Id;
  role: Role;
  department?: Department | null;
}

export interface PermissionContext {
  /** Ma trận đang dùng; bỏ trống = mặc định. */
  matrix?: PermissionMatrix;
  /** Loại dịch vụ của dữ liệu đang thao tác (phạm vi bộ phận). */
  serviceType?: ServiceType;
  /** Chủ sở hữu bản ghi (báo giá "của mình"). */
  ownerId?: Id;
}

const VIEW_LEVELS: PermissionLevel[] = ['F', 'E', 'A', 'R'];
const EDIT_LEVELS: PermissionLevel[] = ['F', 'E'];

interface Rule {
  area: PermissionArea;
  levels: PermissionLevel[];
  /** E/A bị giới hạn theo bộ phận với Nhân viên giá & Quản lý. */
  departmentScoped?: boolean;
  /** E chỉ áp lên bản ghi của chính mình. */
  ownOnly?: boolean;
  /** Điều kiện vai trò bổ sung (sắc thái ghi trong ma trận, vd "E (nhận xét)"). */
  roleCheck?: (role: Role, level: PermissionLevel) => boolean;
}

const RULES: Record<Permission, Rule> = {
  'my_work.view': { area: 'my_work', levels: VIEW_LEVELS },
  'suppliers.view': { area: 'suppliers', levels: VIEW_LEVELS },
  'suppliers.edit': { area: 'suppliers', levels: EDIT_LEVELS, departmentScoped: true },
  'surveys.view': { area: 'surveys', levels: VIEW_LEVELS },
  // Manager có "E (nhận xét)": được nhận xét, không lập phiếu.
  'surveys.edit': {
    area: 'surveys',
    levels: EDIT_LEVELS,
    departmentScoped: true,
    roleCheck: (role, level) => level === 'F' || role !== 'manager',
  },
  'surveys.review': {
    area: 'surveys',
    levels: EDIT_LEVELS,
    departmentScoped: true,
    roleCheck: (role, level) => level === 'F' || role === 'manager',
  },
  'price_sheets.view': { area: 'price_entry', levels: VIEW_LEVELS },
  'price_sheets.edit': { area: 'price_entry', levels: EDIT_LEVELS, departmentScoped: true },
  'approvals.view': { area: 'price_approval', levels: ['A', 'R'] },
  'approvals.approve': { area: 'price_approval', levels: ['A'], departmentScoped: true },
  'rates.view': { area: 'rates', levels: VIEW_LEVELS },
  'quotes.view': { area: 'quotes', levels: VIEW_LEVELS },
  'quotes.view_all': { area: 'quotes', levels: ['F', 'R'] },
  'quotes.edit': { area: 'quotes', levels: EDIT_LEVELS, ownOnly: true },
  // Quản trị: xem tour đang dùng chung và gỡ chia sẻ; không tạo/sửa tour hay báo giá.
  'tours.moderate': { area: 'admin', levels: ['F'] },
  'rules.view': { area: 'rules', levels: VIEW_LEVELS },
  'rules.edit': { area: 'rules', levels: EDIT_LEVELS },
  'shared_rules.view': { area: 'shared_rules', levels: ['A', 'E', 'R'] },
  'shared_rules.propose': { area: 'shared_rules', levels: ['E'] },
  'shared_rules.approve': { area: 'shared_rules', levels: ['A'] },
  'reports.view': { area: 'reports', levels: ['F', 'R'] },
  'reports.view_all': { area: 'reports', levels: ['F'] },
  'catalog.view': { area: 'catalog', levels: VIEW_LEVELS },
  'catalog.edit': { area: 'catalog', levels: EDIT_LEVELS },
  'admin.view': { area: 'admin', levels: ['F'] },
  'admin.edit': { area: 'admin', levels: ['F'] },
  'audit.view': { area: 'admin', levels: ['F', 'R'] },
};

const SCOPED_ROLES: Role[] = ['staff', 'manager'];

export function levelOf(matrix: PermissionMatrix, role: Role, area: PermissionArea): PermissionLevel {
  return matrix[role]?.[area] ?? 'none';
}

export function can(
  user: PermissionSubject | null | undefined,
  permission: Permission,
  ctx: PermissionContext = {},
): boolean {
  if (!user) return false;
  const rule = RULES[permission];
  const level = levelOf(ctx.matrix ?? DEFAULT_PERMISSION_MATRIX, user.role, rule.area);
  if (!rule.levels.includes(level)) return false;
  if (rule.roleCheck && !rule.roleCheck(user.role, level)) return false;

  // Phạm vi bộ phận: chỉ chặn khi biết loại dịch vụ của dữ liệu và mức không phải F.
  if (rule.departmentScoped && level !== 'F' && ctx.serviceType && SCOPED_ROLES.includes(user.role)) {
    const allowed = user.department ? DEPARTMENT_SERVICE_TYPES[user.department] : [];
    if (!allowed.includes(ctx.serviceType)) return false;
  }
  // "Của mình": E chỉ sửa bản ghi do chính mình sở hữu.
  if (rule.ownOnly && level === 'E' && ctx.ownerId && ctx.ownerId !== user.id) return false;
  return true;
}

/** Loại dịch vụ người dùng được tạo/sửa/duyệt (null = mọi loại). */
export function editableServiceTypes(user: PermissionSubject): ServiceType[] | null {
  if (!SCOPED_ROLES.includes(user.role)) return null;
  return user.department ? DEPARTMENT_SERVICE_TYPES[user.department] : [];
}

/**
 * Xoá NCC: theo mã quyền BE `supplier.delete` — mặc định Quản lý & Quản trị, Quản trị cấp thêm / bớt cho
 * từng người ở màn Vai trò & quyền. Mock (không có mã quyền): Quản lý, Quản trị.
 * Quản lý / Nhân viên giá chỉ xoá NCC thuộc bộ phận mình (BE kiểm tra lại).
 */
export function canDeleteSupplier(
  user: PermissionSubject | null | undefined,
  codes: readonly string[] | null,
  serviceType?: ServiceType,
): boolean {
  if (!user) return false;
  const granted = codes
    ? codes.includes('supplier.delete')
    : user.role === 'manager' || user.role === 'admin';
  if (!granted) return false;
  if (serviceType && SCOPED_ROLES.includes(user.role)) {
    const allowed = user.department ? DEPARTMENT_SERVICE_TYPES[user.department] : [];
    return allowed.includes(serviceType);
  }
  return true;
}

export type { PermissionArea, PermissionLevel, PermissionMatrix };

/**
 * Gửi báo giá thẳng cho khách, không cần Trưởng BP Thị trường duyệt: mã quyền BE `quotation.send_direct` — mặc định
 * Sale; Quản trị bớt cho từng Sale ở màn Vai trò & quyền. Mock (không có mã quyền): mọi Sale.
 */
export function canSendQuotationDirect(
  user: PermissionSubject | null | undefined,
  codes: readonly string[] | null,
): boolean {
  if (!user) return false;
  return codes ? codes.includes('quotation.send_direct') : user.role === 'seller';
}

/**
 * Gửi bảng giá có hiệu lực ngay, không qua hàng đợi duyệt: mã quyền BE `price_sheet.submit_direct` — mặc
 * định Nhân viên giá và Quản lý; Quản trị bớt cho từng tài khoản ở màn Vai trò & quyền → bảng giá của người
 * đó phải chờ Quản lý bộ phận duyệt. Mock (không có mã quyền): Nhân viên giá và Quản lý.
 */
export function canSubmitPriceSheetDirect(
  user: PermissionSubject | null | undefined,
  codes: readonly string[] | null,
): boolean {
  if (!user) return false;
  return codes
    ? codes.includes('price_sheet.submit_direct')
    : user.role === 'staff' || user.role === 'manager';
}

/** Duyệt / trả về báo giá trước khi gửi: mã quyền BE `quotation.approve` — mặc định Trưởng BP Thị trường (0055). */
export function canApproveQuotation(
  user: PermissionSubject | null | undefined,
  codes: readonly string[] | null,
): boolean {
  if (!user) return false;
  return codes ? codes.includes('quotation.approve') : user.role === 'sales_head';
}

/**
 * Cấu hình tỷ giá VND/USD theo kỳ: mã quyền BE `exchange_rate.manage` — mặc định chỉ Tổng quản.
 * Mock (không có mã quyền): Tổng quản.
 */
export function canManageExchangeRates(
  user: PermissionSubject | null | undefined,
  codes: readonly string[] | null,
): boolean {
  if (!user) return false;
  return codes ? codes.includes('exchange_rate.manage') : user.role === 'department_head';
}
