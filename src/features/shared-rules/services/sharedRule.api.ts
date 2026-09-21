import { httpClient } from '@/services/httpClient';
import type {
  SharedRuleService,
  SharedPriceRule,
  SharedRuleStatsSummary,
  SharedRuleQuery,
  ApproveSharedRuleInput,
  RejectSharedRuleInput,
} from './sharedRule.types';
import type { Paginated, Id } from '@/types/common';

export const sharedRuleApiService: SharedRuleService = {
  getStats: () =>
    httpClient<SharedRuleStatsSummary>('/department/shared-rules/stats'),

  listRules: (query: SharedRuleQuery = {}) => {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    if (query.department && query.department !== 'all') params.set('department', query.department);
    if (query.category && query.category !== 'all') params.set('category', query.category);
    return httpClient<Paginated<SharedPriceRule>>(`/department/shared-rules?${params.toString()}`);
  },

  getRuleById: (id: Id) =>
    httpClient<SharedPriceRule>(`/department/shared-rules/${id}`),

  approveRule: (input: ApproveSharedRuleInput) =>
    httpClient<SharedPriceRule>(`/department/shared-rules/${input.ruleId}/approve`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  rejectRule: (input: RejectSharedRuleInput) =>
    httpClient<SharedPriceRule>(`/department/shared-rules/${input.ruleId}/reject`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};
