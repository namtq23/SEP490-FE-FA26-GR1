import { httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';
import { toPriceException, toPriceRule, type ApiRule, type ApiRuleCondition } from './rule.mapper';
import type { SheetRules } from './sheet-rules.types';

/** `PriceSheetRules` của BE (các trường FE dùng). */
export interface ApiSheetRules {
  context: { segmentIds: number[]; periodFrom: string; periodTo: string };
  rules: {
    rule: ApiRule;
    source: 'SUPPLIER' | 'GENERAL';
    segmentIds: number[];
    pendingConditions: ApiRuleCondition[];
    overridden: boolean;
  }[];
}

export function toSheetRules(res: ApiSheetRules): SheetRules {
  return {
    segmentIds: res.context.segmentIds.map(String),
    periodFrom: res.context.periodFrom,
    periodTo: res.context.periodTo,
    rules: res.rules.map((m) => ({
      rule: m.source === 'SUPPLIER' ? toPriceException(m.rule) : toPriceRule(m.rule),
      source: m.source === 'SUPPLIER' ? 'supplier' : 'general',
      segmentIds: m.segmentIds.map(String),
      pendingConditions: toPriceRule({ ...m.rule, conditions: m.pendingConditions }).conditions,
      overridden: m.overridden,
    })),
  };
}

export const sheetRulesApi = {
  forSheet: async (sheetId: Id): Promise<SheetRules> =>
    toSheetRules(await httpClient.get<ApiSheetRules>(`/price-sheets/${sheetId}/rules`)),
};
