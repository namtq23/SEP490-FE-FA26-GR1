import { describe, expect, it } from 'vitest';
import {
  toQuotationDetail,
  type BackendQuotationDetail,
  type BackendQuotationItem,
} from './quotation-detail.api';
import { toApiBuilderModel } from './quotation-builder.adapter';
import { toApiItemPatch } from './quotation-builder-patch';
import { storedOptionDiff } from './quotation-option-diff';

const row: BackendQuotationItem = {
  id: 1,
  itemOrder: 1,
  name: 'Dịch vụ có tên bất kỳ',
  description: 'Ghi chú nội bộ',
  dayNumber: 2,
  serviceCategory: 'DINING',
  quantity: 21,
  occurrenceCount: 2,
  unit: 'MEAL',
  supplierFocQuantity: 1,
  costQuantity: 20,
  saleQuantity: 21,
  costUnitPrice: 12,
  unitPrice: 13.8,
  costTotalAmount: 480,
  totalAmount: 579.6,
  priceSource: 'ESTIMATE',
  isApplied: true,
  optionIds: [10, 11],
};
const raw: BackendQuotationDetail = {
  id: 1,
  quotationNumber: 'BG-TEST',
  versionNumber: 1,
  status: 'DRAFT',
  createdBy: 2,
  tourName: 'Tour',
  partnerName: 'Partner',
  marketSegmentId: 1,
  startDate: '2026-12-10',
  endDate: '2026-12-12',
  payingGuestCount: 20,
  focGuestCount: 1,
  currencyCode: 'USD',
  exchangeRateBaseCurrency: 'VND',
  exchangeRate: 26000,
  markupPercent: 15,
  isNoShopping: true,
  totalCostAmount: 700,
  totalAmount: 900,
  pricePerPerson: 45,
  singleRoomSupplement: 90,
  validUntil: '2026-11-30',
  createdAt: '2026-10-27T00:00:00Z',
  sentAt: null,
  confirmedAt: null,
  cancelledAt: null,
  cancelReason: null,
  items: [row],
  itinerary: [{ dayNumber: 2, title: 'Hạ Long', description: 'Ghi chú ngày' }],
  dailyTotals: [],
  paxTiers: [],
  terms: [],
  options: [
    {
      id: 10,
      code: 'A',
      name: 'A',
      isSelected: true,
      itemIds: [1],
      totalCostAmount: 700,
      totalAmount: 900,
      pricePerPerson: 45,
    },
    {
      id: 11,
      code: 'B',
      name: 'B',
      isSelected: false,
      itemIds: [1],
      totalCostAmount: 800,
      totalAmount: 1000,
      pricePerPerson: 50,
    },
  ],
};
const model = (detail = raw) => toApiBuilderModel(toQuotationDetail(detail), detail);

describe('shared quotation UI with stored data', () => {
  it('compares explicit memberships without falling back to A for missing B rows', () => {
    const detail = { ...raw, options: raw.options.map((o) => (o.code === 'B' ? { ...o, itemIds: [] } : o)) };
    const { quote, calculation } = model(detail);
    const diff = storedOptionDiff(quote, calculation, detail);
    expect(diff.days.find((d) => d.dayNo === 2)?.rows[0].cells.B?.items).toEqual([]);
    expect(diff.diffCount).toBe(1);
  });
  it('uses explicit day/type metadata and server totals, independent of service names/client formulas', () => {
    const { quote, calculation } = model();
    expect(quote.items[0]).toMatchObject({ dayNo: 2, serviceType: 'restaurant', apiItemId: 1 });
    expect(quote.itinerary).toHaveLength(3);
    expect(quote.itinerary[1]).toMatchObject({ title: 'Hạ Long', note: 'Ghi chú ngày' });
    expect(calculation.items[0]).toMatchObject({
      subtotalCostUsd: 480,
      subtotalUsd: 579.6,
      quantity: 21,
      focQty: 1,
    });
    expect(calculation.totals).toMatchObject({ totalCostUsd: 700, totalRevenueUsd: 900, pricePerPaxUsd: 45 });
  });
  it('UC-Q05: phụ thu phòng đơn lấy số áp dụng của BE; chưa có thì dùng số đã lưu', () => {
    const pricing = {
      items: [],
      rules: [],
      warnings: [],
      drift: [],
      marginFloorPct: null,
      totals: { baseCostAmount: 0, adjustmentAmount: 0 },
      singleSupplement: { auto: 44.8, manual: null, effective: 44.8, source: 'AUTO', byOption: [] },
    } as unknown as Parameters<typeof toApiBuilderModel>[2];
    const withAuto = toApiBuilderModel(toQuotationDetail(raw), raw, pricing);
    expect(withAuto.calculation.totals.singleSupplementPerPaxUsd).toBe(44.8);
    expect(model().calculation.totals.singleSupplementPerPaxUsd).toBe(90);
  });
  it('E1-06: dòng khách sạn có phòng đơn mang phụ thu của dòng; dòng khác / 0 phòng thì không', () => {
    const hotel: BackendQuotationItem = {
      ...row,
      id: 2,
      serviceCategory: 'ACCOMMODATION',
      unit: 'ROOM',
      quantity: 11,
      occurrenceCount: 2,
      singleRoomCount: 2,
      singleSupplementCost: 20,
      singleSupplementPrice: 23,
      singleSupplementTotal: 92,
      optionIds: [10, 11],
    };
    const detail = {
      ...raw,
      items: [row, hotel, { ...hotel, id: 3, singleRoomCount: 0, singleSupplementTotal: 0 }],
      options: raw.options.map((o) => ({ ...o, itemIds: [1, 2, 3] })),
    };
    const { calculation } = model(detail);
    expect(calculation.items.find((c) => c.itemId === '2')?.singleSupplement).toEqual({
      rooms: 2,
      nights: 2,
      unitUsd: 23,
      totalUsd: 92,
    });
    expect(calculation.items.find((c) => c.itemId === '3')?.singleSupplement).toBeUndefined();
    expect(calculation.items.find((c) => c.itemId === '1')?.singleSupplement).toBeUndefined();
  });

  it('uses exact option membership for A/B selection and keeps shared rows singular', () => {
    const onlyB = { ...row, id: 2, serviceCategory: 'ACCOMMODATION', optionIds: [11] };
    const detail = {
      ...raw,
      items: [row, onlyB],
      options: raw.options.map((o) => (o.id === 11 ? { ...o, itemIds: [1, 2] } : o)),
    };
    expect(model(detail).quote.items).toHaveLength(2);
    expect(model(detail).calculation.items.find((i) => i.itemId === '2')?.included).toBe(false);
    const changed = { ...detail, options: detail.options.map((o) => ({ ...o, isSelected: o.id === 11 })) };
    expect(model(changed).calculation.items.find((i) => i.itemId === '2')?.included).toBe(true);
  });
  it('keeps unassigned rows visible without assigning a made-up day', () => {
    const { quote } = model({ ...raw, items: [{ ...row, dayNumber: null }] });
    expect(quote.items[0].dayNo).toBe(0);
    expect(quote.itinerary.at(-1)?.title).toBe('Chưa phân ngày');
  });
  it('rejects missing service classification instead of guessing from a name', () => {
    expect(() => model({ ...raw, items: [{ ...row, name: 'Hotel 5 star', serviceCategory: null }] })).toThrow(
      'chưa có loại dịch vụ',
    );
  });
  it('does not count an option when the server has no selection', () => {
    expect(
      model({ ...raw, options: raw.options.map((o) => ({ ...o, isSelected: false })) }).calculation.items[0]
        .included,
    ).toBe(false);
  });
});
describe('shared inline controls → real API', () => {
  it('changes markup by setting the backend selling unit price', () => {
    expect(toApiItemPatch(row, { markupPct: 20, quotedUnitUsd: null }, raw)).toEqual({ unitPrice: 14.4 });
    // Để trống markup → về giá bán theo quy tắc (BE tính).
    expect(toApiItemPatch(row, { markupPct: null }, raw)).toEqual({ salePriceMode: 'AUTO' });
  });
  it('preserves independent sale/cost quantity policies and occurrence counts', () => {
    expect(toApiItemPatch(row, { quantity: 25, focQty: 2 }, raw)).toEqual({
      quantity: 25,
      supplierFocQuantity: 2,
      costQuantity: 23,
      saleQuantity: 25,
    });
    expect(toApiItemPatch({ ...row, saleQuantity: 20 }, { quantity: 25, focQty: 2 }, raw).saleQuantity).toBe(
      23,
    );
  });
  it('maps notes and moving a row without sending generated totals or mock fields', () => {
    expect(toApiItemPatch(row, { note: 'Lưu thật', dayNo: 3 }, raw)).toEqual({
      description: 'Lưu thật',
      dayNumber: 3,
    });
  });
});
