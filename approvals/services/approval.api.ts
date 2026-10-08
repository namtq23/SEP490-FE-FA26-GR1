import { httpClient } from '@/lib/http-client';
import type { ApprovalService } from './approval.service';

export const approvalApi: ApprovalService = {
  queue: (filter) => httpClient.get('/approvals', { serviceTypes: filter?.serviceTypes }),
  approve: (sheetId, input) => httpClient.post(`/approvals/${sheetId}/approve`, input),
  returnSheet: (sheetId, input) => httpClient.post(`/approvals/${sheetId}/return`, input),
};
