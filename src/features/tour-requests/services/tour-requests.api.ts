import { httpClient } from '@/lib/http-client';
import type { TourRequestsService } from './tour-requests.types';

/** Yêu cầu tour đối tác — dữ liệu DB, không dùng mock. */
export const tourRequestsService: TourRequestsService = {
  list: (query = {}) => httpClient.get('/tour-requests', { ...query }),
  get: (id) => httpClient.get(`/tour-requests/${id}`),
  create: (input) => httpClient.post('/tour-requests', input),
  update: (id, input) => httpClient.patch(`/tour-requests/${id}`, input),
  remove: (id) => httpClient.delete(`/tour-requests/${id}`),
};
