import type { Id, Paginated } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type {
  ApprovalService,
  ApprovalQueueQuery,
  PriceApprovalSummary,
  PriceApprovalDetail,
  ApprovePriceInput,
  ReturnPriceInput,
} from './approval.types';

export const approvalApiService: ApprovalService = {
  getQueue(query: ApprovalQueueQuery = {}): Promise<Paginated<PriceApprovalSummary>> {
    const params = new URLSearchParams();
    if (query.page) params.append('page', String(query.page));
    if (query.pageSize) params.append('pageSize', String(query.pageSize));
    if (query.search) params.append('search', query.search);
    if (query.status && query.status !== 'all') params.append('status', query.status);

    return httpClient<Paginated<PriceApprovalSummary>>(`/approvals?${params.toString()}`);
  },

  getDetail(id: Id): Promise<PriceApprovalDetail> {
    return httpClient<PriceApprovalDetail>(`/approvals/${id}`);
  },

  approve(input: ApprovePriceInput): Promise<PriceApprovalDetail> {
    return httpClient<PriceApprovalDetail>(`/approvals/${input.sheetId}/approve`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  returnSheet(input: ReturnPriceInput): Promise<PriceApprovalDetail> {
    return httpClient<PriceApprovalDetail>(`/approvals/${input.sheetId}/return`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
};
