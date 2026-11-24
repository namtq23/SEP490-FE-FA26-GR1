import { httpClient } from '@/lib/http-client';
import type { QuotationService } from './quotation.service';
import { listQuotationRows } from './quotation-list.api';
import { getQuotationDetail, toQuotationDetail } from './quotation-detail.api';

export const quotationApi: QuotationService = {
  list: listQuotationRows,
  get: getQuotationDetail,
  revisions: (id) => httpClient.get(`/quotations/${id}/revisions`),
  create: (header) => httpClient.post('/quotations', header),
  updateHeader: (id, header) => httpClient.patch(`/quotations/${id}`, header),
  updateItinerary: (id, days) => httpClient.put(`/quotations/${id}/itinerary`, { days }),
  addRateItems: (id, dayNo, cellIds) =>
    httpClient.post(`/quotations/${id}/items/from-rates`, { dayNo, cellIds }),
  addManualItem: (id, input) => httpClient.post(`/quotations/${id}/items/manual`, input),
  updateItem: (id, itemId, patch) => httpClient.patch(`/quotations/${id}/items/${itemId}`, patch),
  duplicateItem: (id, itemId) => httpClient.post(`/quotations/${id}/items/${itemId}/duplicate`),
  removeItem: (id, itemId) => httpClient.delete(`/quotations/${id}/items/${itemId}`),
  setSelectedOption: (id, code) => httpClient.patch(`/quotations/${id}/selected-option`, { code }),
  rateChoices: (q) =>
    httpClient.get('/rates/choices', {
      serviceType: q.serviceType,
      useDate: q.useDate,
      segmentId: q.segmentId,
      regionId: q.regionId,
      supplierId: q.supplierId,
    }),
  vehicleChoices: (id) => httpClient.get(`/quotations/${id}/vehicle-choices`),
  replaceItem: (id, itemId, cellId) => httpClient.put(`/quotations/${id}/items/${itemId}/rate`, { cellId }),
  addOptionVariant: (id, itemId, cellId, target, name) =>
    httpClient.post(`/quotations/${id}/options/variants`, { itemId, cellId, target, name }),
  createOption: (id, name) => httpClient.post(`/quotations/${id}/options`, { name }),
  renameOption: (id, code, name) => httpClient.patch(`/quotations/${id}/options/${code}`, { name }),
  removeOption: (id, code) => httpClient.delete(`/quotations/${id}/options/${code}`),
  setPaxTiers: (id, tiers, focPerPaying) =>
    httpClient.put(`/quotations/${id}/pax-tiers`, { tiers, focPerPaying }),
  setRuleDecision: (id, decision) => httpClient.put(`/quotations/${id}/rule-decisions`, decision),
  markSent: (id, reason) => httpClient.post(`/quotations/${id}/send`, reason ? { reason } : {}),
  markUnderReview: (id, reason) => httpClient.post(`/quotations/${id}/review`, { reason }),
  reopen: (id) => httpClient.post(`/quotations/${id}/reopen`),
  confirm: (id, reason) => httpClient.post(`/quotations/${id}/confirm`, reason ? { reason } : {}),
  cancel: (id, reason) => httpClient.post(`/quotations/${id}/cancel`, { reason }),
  advanceStage: (id, to, reason) =>
    httpClient.post(`/quotations/${id}/stage`, reason ? { to, reason } : { to }),
  // Báo giá mới (mã mới, v1, Nháp) sao chép từ bản này; BE trả chi tiết báo giá.
  duplicate: async (id) => toQuotationDetail(await httpClient.post(`/quotations/${id}/duplicate`)),
  // BE không có /quotations/partners (request sẽ rơi vào /quotations/:id → 400);
  // danh bạ đối tác lấy từ /partners.
  partnerSuggestions: async () => {
    const page = await httpClient.get<{ data: { name: string }[] }>('/partners', {
      page: 1,
      pageSize: 100,
    });
    return [...new Set((page?.data ?? []).map((p) => p.name).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'vi'),
    );
  },
};
