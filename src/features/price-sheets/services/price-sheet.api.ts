import { httpClient } from '@/lib/http-client';
import type { PriceSheetService } from './price-sheet.service';

export const priceSheetApi: PriceSheetService = {
  list: (filter) =>
    httpClient.get('/price-sheets', {
      status: filter?.status,
      serviceType: filter?.serviceType,
      seasonId: filter?.seasonId,
      supplierId: filter?.supplierId,
      search: filter?.search,
    }),
  get: (id) => httpClient.get(`/price-sheets/${id}`),
  create: (input) => httpClient.post('/price-sheets', input),
  saveCells: (sheetId, patches, meta) => httpClient.put(`/price-sheets/${sheetId}/cells`, { patches, meta }),
  submit: (sheetId) => httpClient.post(`/price-sheets/${sheetId}/submit`),
  createNewVersion: (sheetId) => httpClient.post(`/price-sheets/${sheetId}/new-version`),
  listCopySources: (sheetId) => httpClient.get(`/price-sheets/${sheetId}/copy-sources`),
  getSourceCells: (sheetId) => httpClient.get(`/price-sheets/${sheetId}/cells`),
  history: (sheetId) => httpClient.get(`/price-sheets/${sheetId}/history`),
};
