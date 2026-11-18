import type { PermissionDef, RoleWithPermissions } from './role-permission.types';

/** Bản sao dữ liệu mặc định của BE (migrations 0002, 0006, 0012) cho chế độ mock. */
export const SEED_PERMISSIONS: PermissionDef[] = [
  { id: 1, code: 'quotation.manage', name: 'Tạo/sửa/gửi/xác nhận/huỷ báo giá', module: 'QUOTATION' },
  { id: 2, code: 'quotation.view', name: 'Xem báo giá', module: 'QUOTATION' },
  { id: 3, code: 'price.manage', name: 'Nhập/sửa hợp đồng và giá dịch vụ', module: 'PRICING' },
  { id: 4, code: 'price.view', name: 'Xem kho giá', module: 'PRICING' },
  { id: 10, code: 'price_sheet.view', name: 'Xem bảng giá', module: 'PRICING' },
  { id: 11, code: 'price_sheet.manage', name: 'Tạo/sửa/gửi duyệt bảng giá', module: 'PRICING' },
  { id: 12, code: 'price_sheet.approve', name: 'Duyệt/trả về bảng giá', module: 'PRICING' },
  { id: 13, code: 'rule.view', name: 'Xem quy tắc giá', module: 'PRICING' },
  { id: 14, code: 'rule.manage', name: 'Tạo/sửa/bật-tắt quy tắc giá', module: 'PRICING' },
  { id: 5, code: 'supplier.manage', name: 'Tạo/sửa nhà cung cấp và dịch vụ', module: 'SUPPLIER' },
  { id: 6, code: 'supplier.view', name: 'Xem nhà cung cấp và dịch vụ', module: 'SUPPLIER' },
  { id: 7, code: 'user.admin', name: 'Quản trị người dùng, vai trò, bộ phận', module: 'ADMIN' },
  { id: 8, code: 'catalog.manage', name: 'Quản lý danh mục nền (mùa, phân khúc)', module: 'CATALOG' },
  { id: 9, code: 'catalog.view', name: 'Xem danh mục nền', module: 'CATALOG' },
];

export const SEED_ROLES: RoleWithPermissions[] = [
  {
    id: 1,
    code: 'TONG_QUAN',
    name: 'Tổng quản',
    permissions: [
      'quotation.view',
      'price.view',
      'supplier.view',
      'catalog.view',
      'price_sheet.view',
      'rule.view',
    ],
  },
  {
    id: 2,
    code: 'QUAN_LY',
    name: 'Quản lý',
    permissions: [
      'quotation.view',
      'price.manage',
      'price.view',
      'supplier.manage',
      'supplier.view',
      'catalog.manage',
      'catalog.view',
      'price_sheet.view',
      'price_sheet.manage',
      'price_sheet.approve',
      'rule.view',
      'rule.manage',
    ],
  },
  {
    id: 3,
    code: 'NHAN_VIEN_GIA',
    name: 'Nhân viên giá',
    permissions: [
      'price.manage',
      'price.view',
      'supplier.manage',
      'supplier.view',
      'catalog.view',
      'price_sheet.view',
      'price_sheet.manage',
      'rule.view',
    ],
  },
  {
    id: 4,
    code: 'SALE',
    name: 'Sale',
    permissions: [
      'quotation.manage',
      'quotation.view',
      'price.view',
      'supplier.view',
      'catalog.view',
      'price_sheet.view',
    ],
  },
  {
    id: 5,
    code: 'QUAN_TRI',
    name: 'Quản trị',
    permissions: ['user.admin', 'catalog.manage', 'catalog.view'],
  },
];
