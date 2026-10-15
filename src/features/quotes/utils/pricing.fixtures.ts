import type { Quotation, QuotationItem, RateChoice } from '../services/quotation.types';
import type { PricingContext, PricingRule } from './pricing.types';

/** Dữ liệu dựng sẵn cho unit test bộ tính (không phụ thuộc kho mock). */

export function makeItem(partial: Partial<QuotationItem> & Pick<QuotationItem, 'id'>): QuotationItem {
  return {
    dayNo: 1,
    sortOrder: 0,
    serviceType: 'restaurant',
    source: 'repository',
    supplierName: 'NCC',
    serviceName: 'Dịch vụ',
    quantity: 1,
    focQty: null,
    quotedUnitUsd: null,
    ...partial,
    snapshot: {
      currency: 'USD',
      net: 10,
      singleSupplement: null,
      focPolicy: null,
      extraKmPrice: null,
      capturedAt: '2026-10-03T08:00:00.000Z',
      ...partial.snapshot,
    },
  };
}

export function makeQuote(items: QuotationItem[], partial: Partial<Quotation> = {}): Quotation {
  return {
    id: 'q-test',
    code: 'BG-TEST',
    revision: 0,
    partnerName: 'Formosa Travel',
    tourName: 'Tour thử',
    segmentId: 'seg-east-asia',
    departureDate: '2026-12-10',
    days: 5,
    nights: 4,
    pax: 20,
    groupFoc: 1,
    exchangeRate: 26000,
    noShopping: true,
    markupPct: 15,
    status: 'draft',
    options: [{ code: 'A' }, { code: 'B' }],
    selectedOption: 'A',
    itinerary: [],
    items,
    ruleDecisions: [],
    ownerId: 'u-thuha',
    createdAt: '2026-10-03T08:00:00.000Z',
    updatedAt: '2026-10-03T08:00:00.000Z',
    ...partial,
  };
}

export const SEASONS: PricingContext['seasons'] = [
  { id: 'ss-td26', name: 'Thu–Đông 2026', startDate: '2026-10-01', endDate: '2026-12-19', priority: 1 },
  {
    id: 'ss-tet27',
    name: 'Cao điểm Noel–Tết 2027',
    startDate: '2026-12-20',
    endDate: '2027-02-15',
    priority: 3,
  },
];

export const WEEKEND_RULE: PricingRule = {
  id: 'rule-weekend',
  name: 'Phụ thu cuối tuần +15% (4–5★)',
  kind: 'surcharge',
  source: 'rule',
  value: { mode: 'percent', amount: 15 },
  serviceTypes: ['hotel'],
  conditions: [
    { attribute: 'star_tier', operator: 'in', values: ['st-4', 'st-5i'] },
    { attribute: 'weekday', operator: 'in', values: ['5', '6'] },
  ],
  validFrom: '2026-10-01',
  validTo: '2027-06-30',
  enabled: true,
};

export function ctxWith(rules: PricingRule[] = [], marginFloorPct: number | null = 12): PricingContext {
  return { rules, seasons: SEASONS, marginFloorPct };
}

/** Khách sạn VND/phòng/đêm. */
export function hotel(id: string, netVnd: number, extra: Partial<QuotationItem> = {}): QuotationItem {
  return makeItem({
    id,
    serviceType: 'hotel',
    supplierId: `sup-${id}`,
    supplierName: `KS ${id}`,
    starTierId: 'st-4',
    quantity: 11,
    rooms: 11,
    nights: 1,
    ...extra,
    snapshot: {
      currency: 'VND',
      net: netVnd,
      singleSupplement: null,
      focPolicy: null,
      extraKmPrice: null,
      capturedAt: '',
      ...extra.snapshot,
    },
  });
}

/** Ô Kho giá (mặc định: xe Việt Trans tuyến Nội Bài – Hà Nội). */
export function rateChoice(partial: Partial<RateChoice> & Pick<RateChoice, 'cellId' | 'net'>): RateChoice {
  return {
    sheetId: 'sh-1',
    sheetVersion: 1,
    supplierId: 'sup-vtr',
    supplierName: 'Việt Trans',
    serviceItemId: `svc-${partial.cellId}`,
    serviceCode: partial.cellId,
    serviceName: 'Sân bay Nội Bài – Hà Nội',
    serviceType: 'vehicle',
    regionId: 'rg-hn',
    segmentId: 'seg-east-asia',
    seasonId: 'ss-td26',
    contractCode: 'VTR-2026',
    contractValidTo: '2027-06-30',
    currency: 'VND',
    singleSupplement: null,
    focPolicy: null,
    extraKmPrice: 24_000,
    validFrom: '2026-10-01',
    validTo: '2027-03-31',
    validity: 'valid',
    ...partial,
  };
}
