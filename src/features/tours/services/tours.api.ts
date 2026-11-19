import { httpClient } from '@/lib/http-client';
import type { ToursService } from './tours.types';

/** Tour templates always use the API. No quotation preview/mock fallback. */
export const toursService: ToursService = {
  list: (query) => httpClient.get('/tours', { ...query }),
  creators: () => httpClient.get('/tours/creators'),
  get: (id) => httpClient.get(`/tours/${encodeURIComponent(id)}`),
  create: (input) => httpClient.post('/tours', input),
  update: (id, input) => httpClient.patch(`/tours/${encodeURIComponent(id)}`, input),
  setStatus: (id, status) => httpClient.patch(`/tours/${encodeURIComponent(id)}/status`, { status }),
  reorderDays: (id, order) => httpClient.put(`/tours/${encodeURIComponent(id)}/days/order`, { order }),
  removeDay: (id, day) => httpClient.delete(`/tours/${encodeURIComponent(id)}/days/${day}`),
  insertDay: (id, at) => httpClient.post(`/tours/${encodeURIComponent(id)}/days`, { at }),
  // BE nhận strictObject → bỏ `supplierName`/`supplierId` (chỉ để hiển thị) trước khi gửi.
  saveDay: (id, day, input) =>
    httpClient.put(`/tours/${encodeURIComponent(id)}/days/${day}`, {
      ...input,
      items: input.items.map(({ supplierName: _name, supplierId: _supplier, ...item }) => item),
    }),
  duplicate: (id, name) =>
    httpClient.post(`/tours/${encodeURIComponent(id)}/duplicate`, name ? { name } : {}),
  remove: (id) => httpClient.delete(`/tours/${encodeURIComponent(id)}`),
};
