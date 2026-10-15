import { httpClient } from '@/lib/http-client';
import type { RuleService } from './rule.service';

export const ruleApi: RuleService = {
  listRules: () => httpClient.get('/rules'),
  saveRule: (input, id) => (id ? httpClient.put(`/rules/${id}`, input) : httpClient.post('/rules', input)),
  setRuleStatus: (id, status) => httpClient.patch(`/rules/${id}/status`, { status }),
  listExceptions: () => httpClient.get('/rule-exceptions'),
  saveException: (input, id) =>
    id ? httpClient.put(`/rule-exceptions/${id}`, input) : httpClient.post('/rule-exceptions', input),
  setExceptionStatus: (id, status) => httpClient.patch(`/rule-exceptions/${id}/status`, { status }),
  listSharedRules: () => httpClient.get('/shared-rules'),
  saveSharedDraft: (input, id) =>
    id ? httpClient.put(`/shared-rules/${id}`, input) : httpClient.post('/shared-rules', input),
  proposeShared: (id) => httpClient.post(`/shared-rules/${id}/propose`),
  approveShared: (id, input) => httpClient.post(`/shared-rules/${id}/approve`, input),
  rejectShared: (id, input) => httpClient.post(`/shared-rules/${id}/reject`, input),
  duplicateShared: (id) => httpClient.post(`/shared-rules/${id}/duplicate`),
  getPricingContext: (onDate) => httpClient.get('/rules/pricing-context', { onDate }),
  listSamples: () => httpClient.get('/rules/samples'),
  markupAnalysis: (source) => httpClient.get('/rules/markup-analysis', { source }),
};
