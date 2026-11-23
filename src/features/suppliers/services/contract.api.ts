import { HttpError, httpClient } from '@/lib/http-client';
import type { Id, Paginated } from '@/types/common';
import { pickCurrentContract } from '../utils/contract-status';
import { contractQuery, toContractBody, toContractView, type ApiContract } from './contract.mapper';
import type { PriceContractInput } from './contract.types';
import type { ContractView, SupplierProfile } from './supplier-view.types';

/** HĐ giá của NCC (`/prices/contracts`, BE-PRC-01…09). */

export async function listContracts(supplierId?: Id): Promise<ContractView[]> {
  const res = await httpClient.get<Paginated<ApiContract>>('/prices/contracts', contractQuery(supplierId));
  return res.data.map(toContractView);
}

/** Chi tiết HĐ — sheet sửa luôn gọi theo id. */
export async function getContract(id: Id): Promise<ContractView> {
  return toContractView(await httpClient.get<ApiContract>(`/prices/contracts/${id}`));
}

export async function saveContract(input: PriceContractInput, id?: Id): Promise<ContractView> {
  const saved = id
    ? await httpClient.patch<{ id: number }>(`/prices/contracts/${id}`, toContractBody(input))
    : await httpClient.post<{ id: number }>('/prices/contracts', {
        ...toContractBody(input),
        supplierId: Number(input.supplierId),
      });
  // Lấy lại theo id để có trạng thái/ngày còn lại do BE tính.
  return getContract(String(saved.id));
}

/** Gợi ý số HĐ kế tiếp theo quy ước `<mã NCC>-<năm>-<NN>`. */
export async function nextContractCode(supplierId: Id, year?: number): Promise<string> {
  const res = await httpClient.get<{ contractNumber: string }>('/prices/contracts/next-number', {
    supplierId: Number(supplierId),
    year,
  });
  return res.contractNumber;
}

/** Số HĐ còn trống trong phạm vi 1 NCC (BE kiểm tra theo supplierId). */
export async function isContractCodeAvailable(
  supplierId: Id,
  code: string,
  excludeId?: Id,
): Promise<boolean> {
  const res = await httpClient.get<{ available: boolean }>('/prices/contracts/number-availability', {
    supplierId: Number(supplierId),
    contractNumber: code,
    excludeId: excludeId ? Number(excludeId) : undefined,
  });
  return res.available;
}

/** Hồ sơ NCC: gắn danh sách HĐ, HĐ hiện hành và đếm theo trạng thái. */
export async function withContracts(profile: SupplierProfile): Promise<SupplierProfile> {
  // Người chỉ xem NCC, không có quyền xem giá (vd Quản trị mở NCC để xoá): BE trả 403 → hồ sơ vẫn mở, HĐ trống.
  const contracts = await listContracts(profile.supplier.id).catch((err: unknown) => {
    if (err instanceof HttpError && err.status === 403) return [];
    throw err;
  });
  const contractCounts: SupplierProfile['contractCounts'] = {};
  contracts.forEach((c) => (contractCounts[c.status] = (contractCounts[c.status] ?? 0) + 1));
  return { ...profile, contracts, contractCounts, currentContract: pickCurrentContract(contracts) };
}
