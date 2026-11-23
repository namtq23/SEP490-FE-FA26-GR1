import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id, ServiceType } from '@/types/common';
import type { ContractAddendumInput, PriceContractInput } from '../services/contract.types';
import type { ServiceItemInput } from '../services/service-item.types';
import { supplierService } from '../services/supplier.service';
import type {
  SupplierContact,
  SupplierFilter,
  SupplierInput,
  SupplierPageQuery,
  SupplierStatus,
} from '../services/supplier.types';

export const supplierKeys = {
  all: ['suppliers'] as const,
  list: (filter: SupplierFilter) => [...supplierKeys.all, 'list', filter] as const,
  page: (query: SupplierPageQuery) => [...supplierKeys.all, 'page', query] as const,
  detail: (id: Id) => [...supplierKeys.all, 'detail', id] as const,
  serviceItem: (id: Id) => [...supplierKeys.all, 'service-item', id] as const,
  contract: (id: Id) => [...supplierKeys.all, 'contract', id] as const,
  contracts: (supplierId?: Id) => [...supplierKeys.all, 'contracts', supplierId ?? 'all'] as const,
  addenda: (contractId: Id) => [...supplierKeys.all, 'addenda', contractId] as const,
};

export const useSuppliers = (filter: SupplierFilter = {}) =>
  useQuery({ queryKey: supplierKeys.list(filter), queryFn: () => supplierService.list(filter) });

/** Trang danh sách NCC — giữ trang cũ trên màn trong lúc tải trang mới (không nháy skeleton). */
export const useSupplierPage = (query: SupplierPageQuery) =>
  useQuery({
    queryKey: supplierKeys.page(query),
    queryFn: () => supplierService.page(query),
    placeholderData: keepPreviousData,
  });

/** Mã NCC còn trống không (debounce ở form; rỗng/sai định dạng thì không gọi). */
export const useSupplierCodeAvailable = (code: string, excludeId?: Id) =>
  useQuery({
    queryKey: [...supplierKeys.all, 'code-available', code, excludeId ?? ''] as const,
    queryFn: () => supplierService.isCodeAvailable(code, excludeId),
    enabled: code.length > 0,
    staleTime: 10_000,
  });

export const useSupplier = (id: Id | undefined) =>
  useQuery({
    queryKey: supplierKeys.detail(id ?? ''),
    queryFn: () => supplierService.get(id ?? ''),
    enabled: !!id,
  });

/** Chi tiết mục dịch vụ cho sheet sửa (gọi API theo id, không lấy lại dòng của danh sách). */
export const useServiceItem = (id: Id | undefined, type: ServiceType) =>
  useQuery({
    queryKey: supplierKeys.serviceItem(id ?? ''),
    queryFn: () => supplierService.getServiceItem(id ?? '', type),
    enabled: !!id,
  });

/** Chi tiết HĐ cho sheet sửa (gọi API theo id). */
export const useContract = (id: Id | undefined) =>
  useQuery({
    queryKey: supplierKeys.contract(id ?? ''),
    queryFn: () => supplierService.getContract(id ?? ''),
    enabled: !!id,
  });

/** Số HĐ còn trống trong phạm vi NCC (debounce ở form; sai định dạng thì không gọi). */
export const useContractCodeAvailable = (supplierId: Id | undefined, code: string, excludeId?: Id) =>
  useQuery({
    queryKey: [...supplierKeys.all, 'contract-code', supplierId ?? '', code, excludeId ?? ''] as const,
    queryFn: () => supplierService.isContractCodeAvailable(supplierId ?? '', code, excludeId),
    enabled: !!supplierId && code.length > 0,
    staleTime: 10_000,
  });

/** Gợi ý số HĐ kế tiếp — gọi khi mở form/bấm nút, nên dùng mutation (không toast "Đã lưu"). */
export const useNextContractCode = () =>
  useServiceMutation((supplierId: Id) => supplierService.nextContractCode(supplierId), {
    successMessage: false,
  });

export const useContracts = (supplierId?: Id) =>
  useQuery({
    queryKey: supplierKeys.contracts(supplierId),
    queryFn: () => supplierService.listContracts(supplierId),
  });

const invalidate = [supplierKeys.all, ['price-sheets'], ['rates']];

export const useSaveSupplier = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: SupplierInput }) =>
      id ? supplierService.update(id, input) : supplierService.create(input),
    { invalidate, fieldErrorsInForm: true },
  );

export const useSetSupplierStatus = () =>
  useServiceMutation(
    ({ id, status }: { id: Id; status: SupplierStatus }) =>
      supplierService.setStatus(id, status).then(() => status),
    {
      invalidate,
      successMessage: (status) =>
        status === 'inactive' ? 'Đã ngừng dùng nhà cung cấp' : 'Đã dùng lại nhà cung cấp',
    },
  );

export const useDeleteSupplier = () =>
  useServiceMutation((id: Id) => supplierService.remove(id), {
    invalidate,
    successMessage: 'Đã xoá nhà cung cấp',
  });

export const useSaveContacts = () =>
  useServiceMutation(
    ({ supplierId, contacts }: { supplierId: Id; contacts: Omit<SupplierContact, 'id'>[] }) =>
      supplierService.saveContacts(supplierId, contacts),
    { invalidate },
  );

export const useSaveServiceItem = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: ServiceItemInput }) => supplierService.saveServiceItem(input, id),
    {
      invalidate,
    },
  );

export const useDeactivateServiceItem = () =>
  useServiceMutation(supplierService.deactivateServiceItem, {
    invalidate,
    successMessage: 'Đã ngưng dịch vụ',
  });

export const useSaveContract = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: PriceContractInput }) => supplierService.saveContract(input, id),
    {
      invalidate,
    },
  );

/** Phụ lục của một HĐ — các đợt offer của HĐ nguyên tắc (BE-PRC-29). */
export const useAddenda = (contractId: Id | undefined) =>
  useQuery({
    queryKey: supplierKeys.addenda(contractId ?? ''),
    queryFn: () => supplierService.listAddenda(contractId ?? ''),
    enabled: !!contractId,
  });

export const useSaveAddendum = () =>
  useServiceMutation(
    ({ contractId, id, input }: { contractId: Id; id?: Id; input: ContractAddendumInput }) =>
      supplierService.saveAddendum(contractId, input, id),
    { invalidate, successMessage: (a) => `Đã lưu phụ lục ${a.number} (v${a.version})` },
  );

export const useDeleteAddendum = () =>
  useServiceMutation(supplierService.deleteAddendum, { invalidate, successMessage: 'Đã xoá phụ lục' });
