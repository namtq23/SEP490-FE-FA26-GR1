import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import type { PriceContractInput } from './contract.types';
import type { ServiceItem, ServiceItemInput } from './service-item.types';
import type { ContractView, SupplierProfile, SupplierSummary } from './supplier-view.types';
import type { Supplier, SupplierContact, SupplierFilter, SupplierInput } from './supplier.types';
import { supplierApi } from './supplier.api';
import { supplierMock } from './supplier.mock';

/** NCC, liên hệ, danh mục dịch vụ, HĐ giá (CAP-3, 4, 5). */
export interface SupplierService {
  list(filter?: SupplierFilter): Promise<SupplierSummary[]>;
  get(id: Id): Promise<SupplierProfile>;
  create(input: SupplierInput): Promise<Supplier>;
  update(id: Id, input: SupplierInput): Promise<Supplier>;
  saveContacts(supplierId: Id, contacts: Omit<SupplierContact, 'id'>[]): Promise<Supplier>;
  /** Thêm/sửa mục dịch vụ — mục mới thành hàng mới trong ma trận giá của NCC. */
  saveServiceItem(input: ServiceItemInput, id?: Id): Promise<ServiceItem>;
  /** Ngưng mục dịch vụ (giữ lịch sử giá). */
  deactivateServiceItem(id: Id): Promise<ServiceItem>;
  listContracts(supplierId?: Id): Promise<ContractView[]>;
  saveContract(input: PriceContractInput, id?: Id): Promise<ContractView>;
}

export const supplierService: SupplierService = USE_MOCK ? supplierMock : supplierApi;
