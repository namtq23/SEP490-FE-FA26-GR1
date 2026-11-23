import { httpClient } from '@/lib/http-client';

/** UC-Q08: gợi ý ngưỡng, giá mục tiêu và làm tròn giá/khách. BE chỉ tính, không ghi. */

export interface SuggestionReason {
  ruleId: number;
  ruleName: string;
  kind: 'SURCHARGE' | 'DISCOUNT' | 'FOC';
  /** GAINED: quy tắc mới trúng · LOST: quy tắc không còn trúng. */
  effect: 'GAINED' | 'LOST';
  valueText: string;
}

export interface ThresholdSuggestion {
  kind: 'ADD_GUESTS' | 'SHIFT_DATE';
  title: string;
  detail: string;
  /** Giá trị header cần PATCH để áp dụng. */
  change: { payingGuestCount?: number; startDate?: string; endDate?: string };
  pricePerPerson: { from: number; to: number };
  savingPerPerson: number;
  totalAmount: { from: number; to: number };
  reasons: SuggestionReason[];
}

export interface PriceSuggestions {
  quotationId: number;
  currencyCode: string;
  pricePerPerson: number;
  suggestions: ThresholdSuggestion[];
  note: string;
}

export interface MarkupSnapshot {
  markupPercent: number;
  pricePerPerson: number;
  totalAmount: number;
  marginPct: number;
}

export interface PriceTargetInput {
  targetPricePerPerson?: number;
  targetMarginPct?: number;
  roundTo?: 1 | 5 | 10;
}

export interface PriceTarget {
  quotationId: number;
  currencyCode: string;
  feasible: boolean;
  reason: 'BELOW_COST' | 'UNREACHABLE' | 'NOTHING_TO_ADJUST' | null;
  current: MarkupSnapshot;
  proposed: MarkupSnapshot;
  requestedPricePerPerson: number;
  roundingAdded: number;
  roundTo: number | null;
  fixedItemCount: number;
  adjustableItemCount: number;
  warnings: { code: string; message: string }[];
}

const base = (id: string | number) => `/quotations/${encodeURIComponent(String(id))}/pricing`;

export const getPriceSuggestions = (id: string | number) =>
  httpClient.get<PriceSuggestions>(`${base(id)}/suggestions`);

export const solvePriceTarget = (id: string | number, input: PriceTargetInput) =>
  httpClient.post<PriceTarget>(`${base(id)}/target`, input);
