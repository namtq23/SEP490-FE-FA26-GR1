import { isMock } from '@/lib/config';
import type { Id, Paginated, ServiceType } from '@/types/common';
import type { PriceContractInput } from './contract.types';
import type { ServiceItem, ServiceItemInput } from './service-item.types';
import type { ContractView, SupplierProfile, SupplierSummary } from './supplier-view.types';
import type {
  Supplier,
  SupplierContact,
  SupplierFilter,
  SupplierInput,
  SupplierPageQuery,
} from './supplier.types';
import { supplierApi } from './supplier.api';
import { supplierMock } from './supplier.mock';

/** NCC, liên hệ, danh mục dịch vụ, HĐ giá (CAP-3, 4, 5). */
export interface SupplierService {
  /** Danh sách gọn cho màn khác (tìm nhanh, bảng giá, kho giá). */
  list(filter?: SupplierFilter): Promise<SupplierSummary[]>;
  /** Trang danh sách NCC: phân trang + tìm + lọc phía server. */
  page(query: SupplierPageQuery): Promise<Paginated<SupplierSummary>>;
  get(id: Id): Promise<SupplierProfile>;
  /** Mã NCC còn trống (bỏ qua NCC đang sửa) — form kiểm tra khi gõ. */
  isCodeAvailable(code: string, excludeId?: Id): Promise<boolean>;
  create(input: SupplierInput): Promise<Supplier>;
  update(id: Id, input: SupplierInput): Promise<Supplier>;
  saveContacts(supplierId: Id, contacts: Omit<SupplierContact, 'id'>[]): Promise<Supplier>;
  /** Chi tiết một mục dịch vụ (sheet sửa luôn gọi theo id). */
  getServiceItem(id: Id, type: ServiceType): Promise<ServiceItem>;
  /** Thêm/sửa mục dịch vụ — mục mới thành hàng mới trong ma trận giá của NCC. */
  saveServiceItem(input: ServiceItemInput, id?: Id): Promise<ServiceItem>;
  /** Ngưng mục dịch vụ (giữ lịch sử giá). */
  deactivateServiceItem(id: Id): Promise<ServiceItem>;
  listContracts(supplierId?: Id): Promise<ContractView[]>;
  /** Chi tiết HĐ (sheet sửa luôn gọi theo id). */
  getContract(id: Id): Promise<ContractView>;
  saveContract(input: PriceContractInput, id?: Id): Promise<ContractView>;
}

export const supplierService: SupplierService = isMock('suppliers') ? supplierMock : supplierApi;
