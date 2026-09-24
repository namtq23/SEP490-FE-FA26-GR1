import type { Role } from '@/types/common';
import type { PermissionDefinition, UserPermissionOverride } from '../services/rolePermission.types';

export const permissionFixture: PermissionDefinition[] = [
  { id: 'dashboard.view', group: 'overview', name: 'Xem bảng điều khiển', description: 'Theo dõi thông tin tổng quan và công việc của vai trò.' },
  { id: 'reports.view', group: 'overview', name: 'Xem báo cáo bộ phận', description: 'Xem số liệu và tiến độ định giá.' },
  { id: 'repository.view', group: 'overview', name: 'Tra cứu kho giá', description: 'Đọc dữ liệu bảng giá đã lưu.' },
  { id: 'hotels.view', group: 'accommodation', name: 'Xem khách sạn', description: 'Tra cứu danh sách khách sạn và hạng phòng.' },
  { id: 'hotels.manage', group: 'accommodation', name: 'Quản lý khách sạn', description: 'Thêm và chỉnh sửa khách sạn, hạng phòng.', requires: ['hotels.view'] },
  { id: 'price-sheets.view', group: 'accommodation', name: 'Xem bảng giá phòng', description: 'Tra cứu ma trận giá theo mùa và phân khúc.' },
  { id: 'price-sheets.edit', group: 'accommodation', name: 'Nhập bảng giá phòng', description: 'Tạo và sửa bảng giá phòng.', requires: ['price-sheets.view'] },
  { id: 'price-sheets.approve', group: 'accommodation', name: 'Phê duyệt bảng giá', description: 'Duyệt hoặc trả lại bảng giá đã gửi.', requires: ['price-sheets.view'], sensitive: true },
  { id: 'seasons.manage', group: 'catalog', name: 'Quản lý mùa du lịch', description: 'Thiết lập mùa và thời gian hiệu lực.' },
  { id: 'segments.manage', group: 'catalog', name: 'Quản lý phân khúc', description: 'Thiết lập phân khúc quốc tịch.' },
  { id: 'stars.manage', group: 'catalog', name: 'Quản lý hạng sao', description: 'Chỉnh sửa danh mục hạng sao khách sạn.' },
  { id: 'partners.view', group: 'partners', name: 'Xem đối tác', description: 'Tra cứu nhà cung cấp và dịch vụ.' },
  { id: 'partners.manage', group: 'partners', name: 'Quản lý đối tác', description: 'Thêm và chỉnh sửa nhà cung cấp.', requires: ['partners.view'] },
  { id: 'rules.manage', group: 'partners', name: 'Quản lý quy tắc giá', description: 'Cấu hình quy tắc và ngoại lệ giá.', sensitive: true },
  { id: 'quotations.view', group: 'sales', name: 'Xem báo giá tour', description: 'Tra cứu các báo giá đã tạo.' },
  { id: 'quotations.manage', group: 'sales', name: 'Tạo và sửa báo giá tour', description: 'Lập và chỉnh sửa báo giá cho đối tác.', requires: ['quotations.view'] },
  { id: 'users.view', group: 'security', name: 'Xem người dùng', description: 'Xem danh sách tài khoản nhân sự.' },
  { id: 'users.manage', group: 'security', name: 'Quản lý người dùng', description: 'Thêm, sửa, khóa hoặc mở khóa tài khoản.', requires: ['users.view'], sensitive: true },
  { id: 'roles.manage', group: 'security', name: 'Quản lý vai trò & quyền', description: 'Cấu hình bộ quyền cho từng vai trò.', sensitive: true },
  { id: 'audit.view', group: 'security', name: 'Xem nhật ký kiểm toán', description: 'Theo dõi hoạt động quản trị và thay đổi dữ liệu.' },
];

export const ROLE_ORDER: Role[] = ['admin', 'department_head', 'manager', 'staff', 'seller'];

export const defaultRolePermissions: Record<Role, string[]> = {
  admin: permissionFixture.map((item) => item.id),
  department_head: ['dashboard.view', 'reports.view', 'repository.view', 'hotels.view', 'price-sheets.view', 'price-sheets.approve', 'seasons.manage', 'segments.manage', 'partners.view', 'partners.manage', 'rules.manage', 'audit.view'],
  manager: ['dashboard.view', 'reports.view', 'repository.view', 'hotels.view', 'hotels.manage', 'price-sheets.view', 'price-sheets.edit', 'price-sheets.approve', 'seasons.manage', 'segments.manage', 'partners.view', 'partners.manage', 'rules.manage', 'quotations.view', 'quotations.manage', 'audit.view'],
  staff: ['dashboard.view', 'hotels.view', 'hotels.manage', 'price-sheets.view', 'price-sheets.edit', 'partners.view'],
  seller: ['dashboard.view', 'hotels.view', 'price-sheets.view', 'quotations.view', 'quotations.manage'],
};

// Người dùng đang bị giới hạn bớt quyền so với vai trò
export const defaultUserOverrides: UserPermissionOverride[] = [
  { userId: 'user-007', revoked: ['hotels.manage'], updatedAt: '2026-09-20T00:00:00.000Z' },
];
