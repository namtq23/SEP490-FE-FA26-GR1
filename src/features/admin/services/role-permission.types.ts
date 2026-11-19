/**
 * Vai trò & quyền theo mô hình của BE: bảng `role`, `permission`, `role_permission`
 * (GET /catalog/roles, GET /catalog/permissions, PUT /catalog/roles/:id/permissions).
 * UC-10 Xem quyền vai trò · UC-11 Cập nhật bộ quyền của vai trò.
 */

export interface PermissionDef {
  id: number;
  /** Mã quyền, vd `price_sheet.approve`. */
  code: string;
  name: string;
  /** Nhóm: QUOTATION, PRICING, SUPPLIER, ADMIN, CATALOG. */
  module: string;
}

export interface RoleWithPermissions {
  id: number;
  /** Mã vai trò DB, vd `QUAN_TRI`. */
  code: string;
  name: string;
  /** Mã quyền đang gán. */
  permissions: string[];
}

export interface RolePermissionData {
  roles: RoleWithPermissions[];
  permissions: PermissionDef[];
}

export interface RolePermissionChange {
  roleId: number;
  /** Bộ quyền mới (thay toàn bộ). */
  permissions: string[];
}

/**
 * Bộ quyền của vai trò Quản trị bị khoá (BE cũng chặn): đổi nó là đổi quyền của mọi quản trị viên,
 * kể cả quản trị viên khác.
 */
export const ADMIN_ROLE_CODE = 'QUAN_TRI';

export const isLockedRole = (roleCode: string) => roleCode === ADMIN_ROLE_CODE;

/** Quyền quản trị: không gán thêm cho vai trò khác Quản trị (BE cũng chặn). */
export const ADMIN_PERMISSION_CODE = 'user.admin';

/** Lý do ô bị khoá, hoặc null nếu tick được. `saved` = vai trò đang có quyền này. */
export function lockReason(roleCode: string, permissionCode: string, saved: boolean): string | null {
  if (isLockedRole(roleCode)) return 'Bộ quyền của vai trò Quản trị bị khoá (ảnh hưởng mọi quản trị viên)';
  if (permissionCode === ADMIN_PERMISSION_CODE && !saved)
    return 'Không gán quyền quản trị cho vai trò khác Quản trị';
  return null;
}

export const PERMISSION_MODULE_LABELS: Record<string, string> = {
  QUOTATION: 'Báo giá',
  PRICING: 'Giá & bảng giá',
  SUPPLIER: 'Nhà cung cấp',
  CATALOG: 'Danh mục nền',
  ADMIN: 'Quản trị',
};

/** Thứ tự nhóm trong ma trận; nhóm lạ xếp cuối. */
export const PERMISSION_MODULE_ORDER = ['QUOTATION', 'PRICING', 'SUPPLIER', 'CATALOG', 'ADMIN'];
