import { httpClient } from '@/lib/http-client';
import { toPriceSheet, type ApiPriceSheet } from '@/features/price-sheets/services/price-sheet.mapper';
import { toApprovalQueueRow, type ApiApprovalQueueRow } from './approval.mapper';
import type { ApprovalService } from './approval.service';

export const approvalApi: ApprovalService = {
  queue: async (filter) =>
    (
      await httpClient.get<ApiApprovalQueueRow[]>('/approvals', { serviceTypes: filter?.serviceTypes })
    ).map(toApprovalQueueRow),
  approve: async (sheetId, input) =>
    toPriceSheet(await httpClient.post<ApiPriceSheet>(`/approvals/${sheetId}/approve`, input)),
  returnSheet: async (sheetId, input) =>
    toPriceSheet(await httpClient.post<ApiPriceSheet>(`/approvals/${sheetId}/return`, input)),
};
