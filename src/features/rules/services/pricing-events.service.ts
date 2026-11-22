import { httpClient } from '@/lib/http-client';
import { isMock } from '@/lib/config';
import { RULE_EVENTS, type RuleEvent } from '../utils/rule-events';

/** Sự kiện (Tết, Noel…) cho điều kiện "Sự kiện" của quy tắc giá. BE: GET /pricing-events (BE-RUL-07). */
interface ApiPricingEvent {
  id: number;
  code: string;
  name: string;
  disabled: boolean;
  ranges: { from: string; to: string }[];
}

/** Điều kiện `event` lưu mã sự kiện (`code`), nên id của RuleEvent là code. */
export const toRuleEvent = (e: ApiPricingEvent): RuleEvent => ({
  id: e.code,
  name: e.name,
  ranges: e.ranges,
});

export async function listPricingEvents(): Promise<RuleEvent[]> {
  if (isMock('rules')) return RULE_EVENTS;
  const rows = await httpClient.get<ApiPricingEvent[]>('/pricing-events');
  return rows.map(toRuleEvent);
}
