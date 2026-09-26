import type { Id, Paginated, ListQuery } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type {
  PriceRule,
  PriceException,
  CreatePriceRuleInput,
  CreatePriceExceptionInput,
  MarkupDashboardData,
  RuleService,
} from './rule.types';

export const ruleApiService: RuleService = {
  // === RULES ===
  listRules(query: ListQuery & { category?: string; status?: string } = {}): Promise<Paginated<PriceRule>> {
    const params = new URLSearchParams();
    if (query.page) params.append('page', String(query.page));
    if (query.pageSize) params.append('pageSize', String(query.pageSize));
    if (query.search) params.append('search', query.search);
    if (query.category && query.category !== 'all') params.append('category', query.category);
    if (query.status && query.status !== 'all') params.append('status', query.status);

    return httpClient<Paginated<PriceRule>>(`/rules?${params.toString()}`);
  },

  getRuleById(id: Id): Promise<PriceRule> {
    return httpClient<PriceRule>(`/rules/${id}`);
  },

  createRule(input: CreatePriceRuleInput): Promise<PriceRule> {
    return httpClient<PriceRule>('/rules', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateRule(id: Id, input: Partial<CreatePriceRuleInput>): Promise<PriceRule> {
    return httpClient<PriceRule>(`/rules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  toggleRuleStatus(id: Id): Promise<PriceRule> {
    return httpClient<PriceRule>(`/rules/${id}/toggle`, {
      method: 'POST',
    });
  },

  removeRule(id: Id): Promise<void> {
    return httpClient<void>(`/rules/${id}`, {
      method: 'DELETE',
    });
  },

  // === EXCEPTIONS ===
  listExceptions(query: ListQuery & { status?: string; partnerId?: string } = {}): Promise<Paginated<PriceException>> {
    const params = new URLSearchParams();
    if (query.page) params.append('page', String(query.page));
    if (query.pageSize) params.append('pageSize', String(query.pageSize));
    if (query.search) params.append('search', query.search);
    if (query.status && query.status !== 'all') params.append('status', query.status);
    if (query.partnerId && query.partnerId !== 'all') params.append('partnerId', query.partnerId);

    return httpClient<Paginated<PriceException>>(`/exceptions?${params.toString()}`);
  },

  getExceptionById(id: Id): Promise<PriceException> {
    return httpClient<PriceException>(`/exceptions/${id}`);
  },

  createException(input: CreatePriceExceptionInput): Promise<PriceException> {
    return httpClient<PriceException>('/exceptions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateException(id: Id, input: Partial<CreatePriceExceptionInput>): Promise<PriceException> {
    return httpClient<PriceException>(`/exceptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  toggleExceptionStatus(id: Id): Promise<PriceException> {
    return httpClient<PriceException>(`/exceptions/${id}/toggle`, {
      method: 'POST',
    });
  },

  removeException(id: Id): Promise<void> {
    return httpClient<void>(`/exceptions/${id}`, {
      method: 'DELETE',
    });
  },

  getMarkupAnalysis(filters: { season?: string; starRating?: string } = {}): Promise<MarkupDashboardData> {
    const params = new URLSearchParams();
    if (filters.season && filters.season !== 'all') params.append('season', filters.season);
    if (filters.starRating && filters.starRating !== 'all') params.append('starRating', filters.starRating);
    return httpClient<MarkupDashboardData>(`/rules/markup-analysis?${params.toString()}`);
  },

  approveException(id: Id, comment?: string): Promise<PriceException> {
    return httpClient<PriceException>(`/exceptions/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    });
  },

  rejectException(id: Id, comment?: string): Promise<PriceException> {
    return httpClient<PriceException>(`/exceptions/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    });
  },
};
