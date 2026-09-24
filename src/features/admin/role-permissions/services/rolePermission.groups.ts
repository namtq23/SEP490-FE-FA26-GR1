import type { PermissionGroup } from './rolePermission.types';

export const GROUP_LABELS: Record<PermissionGroup, string> = {
  overview: 'Tổng quan & Báo cáo',
  accommodation: 'Lưu trú & Bảng giá',
  catalog: 'Danh mục nền',
  partners: 'Đối tác dịch vụ',
  sales: 'Báo giá tour',
  security: 'Quản trị hệ thống',
};

export const GROUP_ORDER: PermissionGroup[] = ['overview', 'accommodation', 'catalog', 'partners', 'sales', 'security'];
