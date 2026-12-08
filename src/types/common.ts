/** Kiểu nền dùng chung giữa các feature (không chứa logic). */

export type Id = string;
/** Ngày dạng `yyyy-MM-dd` (không múi giờ). */
export type ISODate = string;
/** Thời điểm ISO 8601 đầy đủ. */
export type ISODateTime = string;

export type Currency = 'VND' | 'USD';

/** 5 loại dịch vụ (service-pricing.md). */
export type ServiceType = 'hotel' | 'vehicle' | 'restaurant' | 'attraction' | 'visa';

/** Bộ phận: Lưu trú · Nhà hàng–Cảnh điểm · Xe–Visa · Thị trường (Sale) · Ban giám đốc. */
export type Department =
  | 'accommodation'
  | 'restaurant_attraction'
  | 'vehicle_visa'
  | 'sales'
  | 'executive';

/**
 * 6 vai trò (roles-permissions.md + specs/truong-bp-sale). Mã chỉ dùng trong code.
 * `sales_head` = Trưởng bộ phận Thị trường (BE `TRUONG_BP_SALE`, specs/truong-bp-sale); `department_head` = Tổng quản.
 */
export type Role = 'department_head' | 'sales_head' | 'manager' | 'staff' | 'seller' | 'admin';

/** Chính sách FOC của NCC, vd "15+1": trả tiền 15 tặng 1. */
export interface FocPolicy {
  paid: number;
  free: number;
}

/** Omit áp lên từng nhánh của union. */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** Bản ghi có dấu thời gian tạo/sửa. */
export interface Timestamps {
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** Trang danh sách chuẩn của BE: `{ data, meta }`. */
export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}
