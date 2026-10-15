import { httpClient } from '@/lib/http-client';
import type { SupplierService } from './supplier.service';

export const supplierApi: SupplierService = {
  list: (filter) =>
    httpClient.get('/suppliers', {
      search: filter?.search,
      type: filter?.type,
      regionId: filter?.regionId,
      contractStatus: filter?.contractStatus,
    }),
  get: (id) => httpClient.get(`/suppliers/${id}`),
  create: (input) => httpClient.post('/suppliers', input),
  update: (id, input) => httpClient.put(`/suppliers/${id}`, input),
  saveContacts: (supplierId, contacts) => httpClient.put(`/suppliers/${supplierId}/contacts`, { contacts }),
  saveServiceItem: (input, id) =>
    id ? httpClient.put(`/service-items/${id}`, input) : httpClient.post('/service-items', input),
  deactivateServiceItem: (id) => httpClient.post(`/service-items/${id}/deactivate`),
  listContracts: (supplierId) => httpClient.get('/contracts', { supplierId }),
  saveContract: (input, id) =>
    id ? httpClient.put(`/contracts/${id}`, input) : httpClient.post('/contracts', input),
};
