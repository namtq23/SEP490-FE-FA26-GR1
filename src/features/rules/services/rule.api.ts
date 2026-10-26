import { httpClient } from '@/lib/http-client';
import {
  toApiStatus,
  toExceptionBody,
  toPriceException,
  toPriceRule,
  toRuleBody,
  type ApiRule,
} from './rule.mapper';
import type { RuleService } from './rule.service';

/**
 * Quy tắc chung & quy tắc riêng KS — BE có API (spec quy-tac-gia §5).
 * Quy tắc dùng chung, ngữ cảnh báo giá, dòng mẫu, phân tích markup BE chưa làm → `rule.service` giữ mock.
 */
export type RuleCrudApi = Pick<
  RuleService,
  'listRules' | 'saveRule' | 'setRuleStatus' | 'listExceptions' | 'saveException' | 'setExceptionStatus'
>;

export const ruleApi: RuleCrudApi = {
  listRules: async () => (await httpClient.get<ApiRule[]>('/rules')).map(toPriceRule),
  saveRule: async (input, id) =>
    toPriceRule(
      id
        ? await httpClient.patch<ApiRule>(`/rules/${id}`, toRuleBody(input))
        : await httpClient.post<ApiRule>('/rules', toRuleBody(input)),
    ),
  setRuleStatus: async (id, status) =>
    toPriceRule(await httpClient.post<ApiRule>(`/rules/${id}/status`, { status: toApiStatus(status) })),
  listExceptions: async () => (await httpClient.get<ApiRule[]>('/rule-exceptions')).map(toPriceException),
  saveException: async (input, id) =>
    toPriceException(
      id
        ? await httpClient.patch<ApiRule>(`/rule-exceptions/${id}`, toExceptionBody(input))
        : await httpClient.post<ApiRule>('/rule-exceptions', toExceptionBody(input)),
    ),
  setExceptionStatus: async (id, status) =>
    toPriceException(
      await httpClient.post<ApiRule>(`/rule-exceptions/${id}/status`, { status: toApiStatus(status) }),
    ),
};
