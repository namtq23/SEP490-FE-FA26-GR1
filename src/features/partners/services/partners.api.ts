import { httpClient } from '@/lib/http-client';
import type { PartnersService } from './partners.types';

/** DB-backed directory. Never substitutes quotation mock names for partner identities. */
export const partnersService: PartnersService = {
  list: (query = {}) => httpClient.get('/partners', { ...query }),
  get: (id) => httpClient.get(`/partners/${id}`),
  create: (input) => httpClient.post('/partners', input),
  update: (id, input) => httpClient.patch(`/partners/${id}`, input),
  remove: (id) => httpClient.delete(`/partners/${id}`),
  assignOwner: (id, input) => httpClient.put(`/partners/${id}/owner`, input),
  ownerHistory: (id) => httpClient.get(`/partners/${id}/owner-history`),
  ownerCandidates: () => httpClient.get('/partners/owner/candidates'),
  bulkTransfer: (input) => httpClient.post('/partners/owner/bulk-transfer', input),
};
