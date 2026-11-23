import type { Id, ServiceType, Timestamps } from '@/types/common';
import type { ContractStatus } from './contract.types';

export type SupplierStatus = 'active' | 'inactive';

export interface SupplierContact {
  id: Id;
  name: string;
  /** Chức vụ, vd "Điều hành", "Sales Manager". */
  title?: string;
  phone?: string;
  email?: string;
  zalo?: string;
  wechat?: string;
  isPrimary: boolean;
}

/** Thuộc tính khách sạn (ERD Hotel): hạng sao, hạng tương đương lấy qua StarTier. */
export interface Hotel {
  starTierId: Id;
  /** Số phòng toàn khách sạn (tham khảo). */
  totalRooms?: number;
  checkInTime?: string;
  checkOutTime?: string;
}

export interface Supplier extends Timestamps {
  id: Id;
  /** Mã ngắn, vd "FUR". */
  code: string;
  name: string;
  nameEn?: string;
  nameZh?: string;
  type: ServiceType;
  regionId: Id;
  /** Vùng miền — chỉ NCC vận chuyển (Miền Bắc / Trung / Nam). */
  vehicleRegionId?: Id;
  /** Tỉnh/thành (thuộc khu vực regionId) — để lọc NCC theo khu vực khi ghép tour. */
  areaId?: Id;
  areaName?: string;
  address: string;
  /** Mã số thuế (10 số, hoặc 10 số-3 số với chi nhánh). */
  taxCode?: string;
  note?: string;
  status: SupplierStatus;
  contacts: SupplierContact[];
  /** Chỉ có với type = 'hotel'. */
  hotel?: Hotel;
  createdBy: Id;
}

export type SupplierInput = Omit<Supplier, 'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'contacts'> & {
  contacts: Omit<SupplierContact, 'id'>[];
};

export interface SupplierFilter {
  search?: string;
  type?: ServiceType;
  regionId?: Id;
  /** "none" = chưa có HĐ hiện hành. */
  contractStatus?: ContractStatus | 'none';
  /** Đang dùng / Ngừng dùng; bỏ trống = cả hai. */
  status?: SupplierStatus;
}

/** Trang danh sách NCC (paging phía server). */
export interface SupplierPageQuery extends SupplierFilter {
  page: number;
  pageSize: number;
}
