import { httpClient } from '@/lib/http-client';

/** Giá theo quy tắc của báo giá thật (BE: docs/specs/spec-be-rul/endpoints.md). BE là nguồn tính duy nhất. */

export interface PricingAdjustment {
  ruleId: number;
  ruleCode: string;
  ruleName: string;
  kind: 'SURCHARGE' | 'DISCOUNT' | 'FOC' | 'MARKUP';
  source: 'SUPPLIER' | 'GENERAL';
  value: { mode: 'PERCENT' | 'AMOUNT'; amount: number; currency: string | null } | null;
  focPolicy: { paid: number; free: number } | null;
  serviceDates: string[];
  hitOccurrences: number;
  unitDelta: number | null;
  totalDelta: number | null;
  focQuantity: number | null;
  isEnabled: boolean;
  disabledReason: string | null;
  decidedBy: number | null;
  decidedAt: string | null;
}

export interface PricingItem {
  itemId: number;
  evaluated: boolean;
  serviceDates: string[];
  net: { amount: number; currencyCode: string; conversionRate: number | null } | null;
  baseCostUnitPrice: number;
  quantity: number;
  supplierFocQuantity: number;
  focMode: 'AUTO' | 'MANUAL';
  focSource: 'PRICE' | 'RULE' | 'MANUAL' | 'NONE';
  costQuantity: number;
  occurrenceCount: number;
  adjustments: PricingAdjustment[];
  costUnitPrice: number;
  markup: { percent: number | null; source: 'RULE' | 'QUOTATION' | 'MANUAL'; ruleId: number | null };
  salePriceMode: 'AUTO' | 'MANUAL';
  unitPrice: number;
  costTotalAmount: number;
  totalAmount: number;
  included: boolean;
}

export interface PricingTotals {
  baseCostAmount: number;
  adjustmentAmount: number;
  totalCostAmount: number;
  totalAmount: number;
  grossMarginAmount: number;
  marginPct: number;
  pricePerPerson: number;
  costPerPerson: number;
}

export interface PricingWarning {
  code: string;
  message: string;
  itemId?: number;
  ruleId?: number;
  data?: Record<string, number | null>;
}

export interface PricingRuleSummary {
  ruleId: number;
  ruleCode: string;
  ruleName: string;
  kind: string;
  itemIds: number[];
  totalDelta: number;
  state: 'ON' | 'OFF' | 'PARTIAL';
}

/** Phụ thu phòng đơn/khách (UC-Q05): BE tự tính từ ô giá khách sạn của phương án đang chọn. */
export interface SingleSupplement {
  /** Tự tính = Σ phụ thu các đêm × (1 + markup), theo tiền báo giá. */
  auto: number;
  /** Sale nhập tay; null = dùng số tự tính. */
  manual: number | null;
  /** Số áp dụng. */
  effective: number;
  /** LOCKED: báo giá đã gửi, số đã chốt lúc gửi. */
  source: 'AUTO' | 'MANUAL' | 'LOCKED';
  byOption: { optionId: number; code: string; isSelected: boolean; auto: number }[];
}

export interface QuotationPricing {
  quotationId: number;
  currencyCode: string;
  pricingDate: string;
  marginFloorPct: number | null;
  items: PricingItem[];
  totals: PricingTotals;
  singleSupplement: SingleSupplement;
  rules: PricingRuleSummary[];
  warnings: PricingWarning[];
  drift: {
    itemId: number;
    reason: 'RULE_ADDED' | 'RULE_CHANGED' | 'RULE_REMOVED';
    ruleId: number | null;
    storedCostUnitPrice: number;
    freshCostUnitPrice: number;
  }[];
}

export interface PricingPreviewInput {
  startDate?: string;
  payingGuestCount?: number;
  focGuestCount?: number;
  marketSegmentId?: number;
  markupPercent?: number;
  items?: { itemId: number; quantity?: number; occurrenceCount?: number; unitPrice?: number }[];
  disabledRules?: { ruleId: number; itemIds?: number[] }[];
}

type FromTo = { from: number; to: number };
export interface PricingPreview extends Omit<QuotationPricing, 'drift' | 'singleSupplement'> {
  compare: { pricePerPerson: FromTo; marginPct: FromTo; totalAmount: FromTo; changedItemIds: number[] };
}

export interface PricingCalendarDay {
  startDate: string;
  pricePerPerson: number;
  marginPct: number;
  totalAmount: number;
  totalCostAmount: number;
  warningCodes: string[];
}

export interface PaxTierPricing {
  quotationId: number;
  currencyCode: string;
  usingDefaultTiers: boolean;
  marginFloorPct: number | null;
  options: { code: string; name: string; isSelected: boolean }[];
  tiers: {
    min: number;
    max: number;
    paying: number;
    foc: number;
    cells: {
      code: string;
      pricePerPerson: number;
      marginPct: number;
      totalAmount: number;
      belowFloor: boolean;
    }[];
    notes: {
      code: 'VEHICLE_RESIZED' | 'VEHICLE_OVER_CAPACITY' | 'VEHICLE_NO_SMALLER';
      itemId: number;
      dayNumber: number | null;
      tone: 'info' | 'warning';
      message: string;
    }[];
  }[];
}

const base = (id: string | number) => `/quotations/${encodeURIComponent(String(id))}/pricing`;

export const getQuotationPricing = (id: string | number) => httpClient.get<QuotationPricing>(base(id));

export const previewQuotationPricing = (id: string | number, input: PricingPreviewInput) =>
  httpClient.post<PricingPreview>(`${base(id)}/preview`, input);

export const getPaxTierPricing = (id: string | number) =>
  httpClient.get<PaxTierPricing>(`${base(id)}/pax-tiers`);

export const getPricingCalendar = (id: string | number, startDates: string[]) =>
  httpClient.post<{ days: PricingCalendarDay[] }>(`${base(id)}/calendar`, { startDates });
