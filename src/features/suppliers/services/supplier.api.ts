import { HttpError, httpClient, type Paginated } from '@/lib/http-client';
import { getContract, listContracts, saveContract, withContracts } from './contract.api';
import { getRoomType, saveRoomType, saveSupplierHotel, withHotel } from './hotel.api';
import type { HotelRoomType, VehicleRoute } from './service-item.types';
import { getRoute, saveRoute, withRoutes } from './transport.api';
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

/** Bước sau mới nối (dịch vụ xe/nhà hàng/vé/visa). */
const notYet = (what: string) => () =>
  Promise.reject(new HttpError(501, `${what} chưa nối API thật — đang làm ở bước tiếp theo`));

/** BE/DB chưa có cột ngưng dùng cho dịch vụ (BE-ACC-13 / gói schema đợt 2): báo rõ, không âm thầm bỏ qua. */
const cannotDeactivate = () =>
  Promise.reject<never>(new HttpError(501, 'Chưa ngưng được dịch vụ: BE/DB chưa có trạng thái ngưng dùng'));

const listQuery = (filter: SupplierFilter = {}) => ({
  search: filter.search?.trim() || undefined,
  serviceCategory: filter.type ? toServiceCategory(filter.type) : undefined,
});

export const supplierApi: SupplierService = {
  // Màn khác (tìm nhanh, bảng giá, kho giá) cần danh sách gọn: lấy 1 trang tối đa 100.
  list: async (filter) => {
    const res = await httpClient.get<Paginated<ApiSupplier>>('/suppliers', {
      ...listQuery(filter),
      pageSize: 100,
    });
    return res.data.map(toSummary);
  },
  page: async ({ page, pageSize, ...filter }) => {
    const res = await httpClient.get<Paginated<ApiSupplier>>('/suppliers', {
      ...listQuery(filter),
      page,
      pageSize,
    });
    return { data: res.data.map(toSummary), meta: res.meta };
  },
  get: async (id) => {
    const profile = await withContracts(
      toProfile(await httpClient.get<ApiSupplierDetail>(`/suppliers/${id}`)),
    );
    if (profile.supplier.type === 'hotel') return withHotel(profile);
    if (profile.supplier.type === 'vehicle') return withRoutes(profile);
    return profile;
  },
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
  getServiceItem: (id, type) => {
    if (type === 'hotel') return getRoomType(id);
    if (type === 'vehicle') return getRoute(id);
    return notYet('Dịch vụ của NCC')();
  },
  saveServiceItem: (input, id) => {
    if (!input.active) return cannotDeactivate();
    if (input.type === 'hotel') return saveRoomType(input as Omit<HotelRoomType, 'id'>, id);
    if (input.type === 'vehicle') return saveRoute(input as Omit<VehicleRoute, 'id'>, id);
    return notYet('Dịch vụ của NCC')();
  },
  deactivateServiceItem: () => cannotDeactivate(),
  listContracts,
  getContract,
  saveContract: (input, id) => saveContract(input, id),
};
