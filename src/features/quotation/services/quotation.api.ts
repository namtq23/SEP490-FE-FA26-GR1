import type { Id } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type { Quotation, QuotationDraft, QuotationQuery, QuotationService, QuoteStatus } from './quotation.types';

export const quotationApiService: QuotationService = {
  list: (query: QuotationQuery = {}) => {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    return httpClient(`/quotations?${params.toString()}`);
  },
  getById: (id: Id) => httpClient<Quotation>(`/quotations/${id}`),
  create: (draft: QuotationDraft) => httpClient<Quotation>('/quotations', { method: 'POST', body: JSON.stringify(draft) }),
  update: (id: Id, draft: QuotationDraft) => httpClient<Quotation>(`/quotations/${id}`, { method: 'PUT', body: JSON.stringify(draft) }),
  changeStatus: (id: Id, status: QuoteStatus) => httpClient<Quotation>(`/quotations/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
