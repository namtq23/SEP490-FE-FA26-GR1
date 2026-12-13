import type { Department, Role, ServiceType } from '@/types/common';

/** Tên vai trò hiển thị (EXPERIENCE › Foundation). */
export const ROLE_LABELS: Record<Role, string> = {
  department_head: 'Tổng quản',
  sales_head: 'Trưởng BP Thị trường',
  manager: 'Quản lý',
  staff: 'Nhân viên giá',
  seller: 'Sale',
  admin: 'Quản trị',
};

export const ROLE_ORDER: Role[] = ['department_head', 'sales_head', 'manager', 'staff', 'seller', 'admin'];

export const DEPARTMENT_LABELS: Record<Department, string> = {
  accommodation: 'Lưu trú',
  restaurant_attraction: 'Nhà hàng–Cảnh điểm',
  vehicle_visa: 'Xe–Visa',
  sales: 'Thị trường (Sale)',
  executive: 'Ban giám đốc',
};

/** Loại dịch vụ thuộc từng bộ phận (phạm vi sửa/duyệt của Nhân viên giá và Quản lý). */
export const DEPARTMENT_SERVICE_TYPES: Record<Department, ServiceType[]> = {
  accommodation: ['hotel'],
  restaurant_attraction: ['restaurant', 'attraction'],
  vehicle_visa: ['vehicle', 'visa'],
  sales: [],
  executive: [],
};

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  hotel: 'Khách sạn',
  vehicle: 'Xe',
  restaurant: 'Nhà hàng',
  attraction: 'Vé tham quan',
  visa: 'Visa',
};

export const SERVICE_TYPE_ORDER: ServiceType[] = ['hotel', 'vehicle', 'restaurant', 'attraction', 'visa'];

/** Lựa chọn của bộ lọc "Loại": bỏ Visa (UC-D09 — visa không còn trong tour/báo giá, xử lý ở bước đoàn). */
export const filterServiceTypes = (types: readonly ServiceType[] = SERVICE_TYPE_ORDER): ServiceType[] =>
  types.filter((t) => t !== 'visa');

/** Đơn vị giá trong ô (service-pricing.md). */
export const SERVICE_UNIT_LABELS: Record<ServiceType, string> = {
  hotel: '/phòng/đêm',
  vehicle: '/chuyến',
  restaurant: '/suất',
  attraction: '/vé',
  visa: '/khách',
};

export function departmentOfServiceType(type: ServiceType): Department {
  const entry = Object.entries(DEPARTMENT_SERVICE_TYPES).find(([, types]) => types.includes(type));
  return (entry?.[0] as Department | undefined) ?? 'accommodation';
}
