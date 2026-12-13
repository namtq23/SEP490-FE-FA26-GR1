import type { Role } from '@/types/common';

/**
 * Ma trận quyền mặc định — chép đúng roles-permissions.md.
 * F = toàn quyền · E = tạo/sửa trong bộ phận · A = duyệt · R = chỉ xem · none = không thấy.
 * Kho mock giữ bản sao để Quản trị chỉnh được (CAP-18).
 */

export type PermissionLevel = 'F' | 'E' | 'A' | 'R' | 'none';

export type PermissionArea =
  | 'my_work'
  | 'suppliers'
  | 'surveys'
  | 'price_entry'
  | 'price_approval'
  | 'rates'
  | 'quotes'
  | 'rules'
  | 'shared_rules'
  | 'reports'
  | 'catalog'
  | 'admin';

export type PermissionMatrix = Record<Role, Record<PermissionArea, PermissionLevel>>;

export const PERMISSION_AREAS: { area: PermissionArea; label: string; note?: string }[] = [
  { area: 'my_work', label: 'Việc của tôi' },
  { area: 'suppliers', label: 'NCC & dịch vụ & HĐ' },
  { area: 'surveys', label: 'Khảo sát khách sạn', note: 'Quản lý: E = nhận xét' },
  { area: 'price_entry', label: 'Nhập bảng giá' },
  { area: 'price_approval', label: 'Duyệt bảng giá' },
  { area: 'rates', label: 'Kho giá' },
  { area: 'quotes', label: 'Báo giá', note: 'R = xem tất cả · E = của mình' },
  { area: 'rules', label: 'Quy tắc & ngoại lệ' },
  { area: 'shared_rules', label: 'Quy tắc dùng chung', note: 'E = đề xuất · A = duyệt' },
  { area: 'reports', label: 'Báo cáo', note: 'R = theo bộ phận' },
  { area: 'catalog', label: 'Danh mục nền (mùa, phân khúc, hạng sao)' },
  { area: 'admin', label: 'Người dùng, phân quyền, nhật ký' },
];

/** Mức hợp lệ cho từng khu vực (Select trong ma trận phân quyền chỉ có các mức này). */
export const AREA_LEVELS: Record<PermissionArea, PermissionLevel[]> = {
  my_work: ['R', 'none'],
  suppliers: ['F', 'E', 'R', 'none'],
  surveys: ['F', 'E', 'R', 'none'],
  price_entry: ['F', 'E', 'R', 'none'],
  price_approval: ['A', 'R', 'none'],
  rates: ['R', 'none'],
  quotes: ['F', 'E', 'R', 'none'],
  rules: ['F', 'E', 'R', 'none'],
  shared_rules: ['A', 'E', 'R', 'none'],
  reports: ['F', 'R', 'none'],
  catalog: ['F', 'E', 'R', 'none'],
  admin: ['F', 'none'],
};

export const PERMISSION_LEVEL_LABELS: Record<PermissionLevel, string> = {
  F: 'Toàn quyền',
  E: 'Tạo/sửa trong bộ phận',
  A: 'Duyệt',
  R: 'Chỉ xem',
  none: 'Không thấy',
};

/** Ký hiệu hiển thị trong ô ma trận (mono). */
export const PERMISSION_LEVEL_SYMBOL: Record<PermissionLevel, string> = {
  F: 'F',
  E: 'E',
  A: 'A',
  R: 'R',
  none: '—',
};

/** Ô bị khoá: Quản trị × Người dùng/phân quyền luôn F. */
export function isLockedCell(role: Role, area: PermissionArea): boolean {
  return role === 'admin' && area === 'admin';
}

export const DEFAULT_PERMISSION_MATRIX: PermissionMatrix = {
  department_head: {
    my_work: 'R',
    suppliers: 'R',
    surveys: 'R',
    price_entry: 'R',
    price_approval: 'A',
    rates: 'R',
    quotes: 'R',
    rules: 'F',
    shared_rules: 'A',
    reports: 'F',
    catalog: 'R',
    admin: 'none',
  },
  // Trưởng BP Thị trường: xem mọi báo giá/giá để duyệt báo giá; không lập báo giá (specs/truong-bp-sale §4).
  sales_head: {
    my_work: 'R',
    suppliers: 'R',
    surveys: 'R',
    price_entry: 'R',
    price_approval: 'none',
    rates: 'R',
    quotes: 'R',
    rules: 'R',
    shared_rules: 'none',
    reports: 'none',
    catalog: 'R',
    admin: 'none',
  },
  manager: {
    my_work: 'R',
    suppliers: 'E',
    surveys: 'E',
    price_entry: 'E',
    price_approval: 'A',
    rates: 'R',
    quotes: 'R',
    // Quản lý: quy tắc thuộc dịch vụ của bộ phận mình (Tổng quản: mọi bộ phận).
    rules: 'E',
    shared_rules: 'E',
    reports: 'R',
    catalog: 'E',
    admin: 'none',
  },
  staff: {
    my_work: 'R',
    suppliers: 'E',
    surveys: 'E',
    price_entry: 'E',
    price_approval: 'none',
    rates: 'R',
    quotes: 'none',
    rules: 'R',
    shared_rules: 'none',
    reports: 'none',
    catalog: 'R',
    admin: 'none',
  },
  seller: {
    my_work: 'R',
    suppliers: 'R',
    surveys: 'R',
    price_entry: 'none',
    price_approval: 'none',
    rates: 'R',
    quotes: 'E',
    rules: 'none',
    shared_rules: 'none',
    reports: 'none',
    catalog: 'none',
    admin: 'none',
  },
  admin: {
    my_work: 'R',
    // Xem NCC để xoá NCC tạo nhầm (quyền supplier.delete, BE migration 0021).
    suppliers: 'R',
    surveys: 'none',
    price_entry: 'none',
    price_approval: 'none',
    rates: 'none',
    quotes: 'none',
    rules: 'none',
    shared_rules: 'none',
    reports: 'none',
    catalog: 'F',
    admin: 'F',
  },
};
