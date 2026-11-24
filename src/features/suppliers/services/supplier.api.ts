import { HttpError, httpClient } from '@/lib/http-client';
import type { Paginated } from '@/types/common';
import {
  getContract,
  isContractCodeAvailable,
  listContracts,
  nextContractCode,
  saveContract,
  withContracts,
} from './contract.api';
import { deleteAddendum, listAddenda, saveAddendum } from './addendum.api';
import { saveSupplierHotel } from './hotel.api';
import { getServiceItem, saveServiceItem, withServiceItems } from './service-items.api';
import {
  toApiStatus,
  toContactBody,
  toProfile,
  toServiceCategory,
  toSupplier,
  toSupplierBody,
  toSummary,
  type ApiSupplier,
  type ApiSupplierDetail,
} from './supplier.mapper';
import type { SupplierService } from './supplier.service';
import type { SupplierFilter } from './supplier.types';

/** BE/DB chưa có cột ngưng dùng cho dịch vụ (BE-ACC-13 / gói schema đợt 2): báo rõ, không âm thầm bỏ qua. */
const cannotDeactivate = () =>
  Promise.reject<never>(new HttpError(501, 'Chưa ngưng được dịch vụ: BE/DB chưa có trạng thái ngưng dùng'));

const listQuery = (filter: SupplierFilter = {}) => ({
  search: filter.search?.trim() || undefined,
  serviceCategory: filter.type ? toServiceCategory(filter.type) : undefined,
  countryId: filter.regionId ? Number(filter.regionId) : undefined,
  status: filter.status ? toApiStatus(filter.status) : undefined,
});

export const supplierApi: SupplierService = {
  // Màn khác (tìm nhanh, bảng giá, kho giá) cần danh sách gọn: lấy 1 trang tối đa 100.
  list: async (filter) => {
    const [res, latest] = await Promise.all([
      httpClient.get<Paginated<ApiSupplier>>('/suppliers', {
        ...listQuery(filter),
        pageSize: 100,
      }),
      httpClient
        .get<Record<string, { id: string; date: string; score: number | null; verdict: 'recommended' | 'conditional' | 'not_recommended' | null }>>('/surveys/latest')
        .catch(() => ({}) as Record<string, { id: string; date: string; score: number | null; verdict: 'recommended' | 'conditional' | 'not_recommended' | null }>),
    ]);
    return res.data.map((item) => {
      const summary = toSummary(item);
      return { ...summary, latestSurvey: latest[summary.supplier.id] ?? null };
    });
  },
  page: async ({ page, pageSize, ...filter }) => {
    const [res, latest] = await Promise.all([
      httpClient.get<Paginated<ApiSupplier>>('/suppliers', {
        ...listQuery(filter),
        page,
        pageSize,
      }),
      httpClient
        .get<Record<string, { id: string; date: string; score: number | null; verdict: 'recommended' | 'conditional' | 'not_recommended' | null }>>('/surveys/latest')
        .catch(() => ({}) as Record<string, { id: string; date: string; score: number | null; verdict: 'recommended' | 'conditional' | 'not_recommended' | null }>),
    ]);
    return {
      data: res.data.map((item) => {
        const summary = toSummary(item);
        return { ...summary, latestSurvey: latest[summary.supplier.id] ?? null };
      }),
      meta: res.meta,
    };
  },
  setStatus: async (id, status) => {
    await httpClient.post(`/suppliers/${id}/${status === 'active' ? 'activate' : 'deactivate'}`);
  },
  remove: async (id) => {
    await httpClient.delete(`/suppliers/${id}`);
  },
  get: async (id) => {
    const profile = await withContracts(
      toProfile(await httpClient.get<ApiSupplierDetail>(`/suppliers/${id}`)),
    );
    return withServiceItems(profile);
  },
  isCodeAvailable: async (code, excludeId) =>
    (
      await httpClient.get<{ available: boolean }>('/suppliers/code-availability', {
        code,
        excludeId: excludeId ? Number(excludeId) : undefined,
      })
    ).available,
  create: async (input) => {
    const created = await httpClient.post<ApiSupplierDetail>('/suppliers', {
      ...toSupplierBody(input),
      serviceCategory: toServiceCategory(input.type),
      contacts: input.contacts.map(toContactBody),
    });
    if (input.type === 'hotel') await saveSupplierHotel(String(created.id), input);
    return toSupplier(created, created.contacts);
  },
  update: async (id, input) => {
    let row = await httpClient.patch<ApiSupplier>(`/suppliers/${id}`, toSupplierBody(input));
    const status = toApiStatus(input.status);
    if (row.status !== status) {
      row = await httpClient.post<ApiSupplier>(
        `/suppliers/${id}/${status === 'ACTIVE' ? 'activate' : 'deactivate'}`,
      );
    }
    if (input.type === 'hotel') await saveSupplierHotel(id, input);
    const detail = await httpClient.put<ApiSupplierDetail>(`/suppliers/${id}/contacts`, {
      contacts: input.contacts.map(toContactBody),
    });
    return toSupplier(row, detail.contacts);
  },
  saveContacts: async (supplierId, contacts) => {
    const detail = await httpClient.put<ApiSupplierDetail>(`/suppliers/${supplierId}/contacts`, {
      contacts: contacts.map(toContactBody),
    });
    return toSupplier(detail, detail.contacts);
  },
  getServiceItem,
  saveServiceItem: (input, id) => (input.active ? saveServiceItem(input, id) : cannotDeactivate()),
  deactivateServiceItem: () => cannotDeactivate(),
  listContracts,
  getContract,
  saveContract: (input, id) => saveContract(input, id),
  nextContractCode,
  isContractCodeAvailable,
  listAddenda,
  saveAddendum,
  deleteAddendum,
};
