import { describe, expect, it } from 'vitest';
import { draftCostBasis, supplierChangeDiff, supplierChangePatch } from './comparison-supplier';
import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../services/quotation-detail.api';
import type { SupplierSelection } from '../components/api-view/QuotationSupplierPicker';
const detail = { currencyCode: 'USD', exchangeRateBaseCurrency: 'VND', exchangeRate: 26000 } as Detail;
const item = {
  dayNumber: 2,
  serviceCategory: 'ACCOMMODATION',
  priceSource: 'REPOSITORY',
  quantity: 11,
  supplierFocQuantity: 0,
  costQuantity: 11,
  saleQuantity: 11,
  occurrenceCount: 1,
} as Item;
const selected = {
  resource: { category: 'ACCOMMODATION', id: 3 },
  name: 'Khách sạn mới',
  price: { id: 286, netPrice: 2600000, currencyCode: 'VND', pricingUnit: 'ROOM' },
} as SupplierSelection;
describe('supplierChangeDiff (E1-07)', () => {
  const dining = {
    baseCostUnitPrice: 10,
    costUnitPrice: 10,
    costQuantity: 20,
    occurrenceCount: 1,
  } as Item;
  it('so giá vốn gốc cũ/mới và thành tiền vốn theo SL tính vốn × số lần', () => {
    expect(supplierChangeDiff(dining, 15)).toEqual({
      oldUnitCost: 10,
      oldIncludesRules: false,
      newUnitCost: 15,
      unitDiff: 5,
      costQuantity: 20,
      occurrenceCount: 1,
      oldLineCost: 200,
      newLineCost: 300,
      lineDiff: 100,
    });
  });
  it('dùng giá vốn sau quy tắc khi dòng cũ chưa có giá gốc; chênh lệch âm khi rẻ hơn', () => {
    const hotel = { costUnitPrice: 100, costQuantity: 11, occurrenceCount: 2 } as Item;
    expect(supplierChangeDiff(hotel, 90.5)).toMatchObject({
      oldUnitCost: 100,
      unitDiff: -9.5,
      oldLineCost: 2200,
      newLineCost: 1991,
      lineDiff: -209,
    });
  });
  it('giữ chênh lệch lẻ (10,10 → 10,40 = +0,30), không làm tròn về 0', () => {
    expect(
      supplierChangeDiff({ ...dining, baseCostUnitPrice: 10.1, costUnitPrice: 10.1 }, 10.4).unitDiff,
    ).toBe(0.3);
  });
  it('đánh dấu giá cũ đã gồm quy tắc khi dòng cũ không lưu giá gốc mà có quy tắc khớp', () => {
    const ruled = { costUnitPrice: 12, adjustmentCount: 1, costQuantity: 20, occurrenceCount: 1 } as Item;
    expect(supplierChangeDiff(ruled, 10)).toMatchObject({ oldUnitCost: 12, oldIncludesRules: true });
    expect(supplierChangeDiff({ ...ruled, adjustmentCount: 0 }, 10).oldIncludesRules).toBe(false);
  });
  it('dùng SL tính vốn / số lần đang nhập thay cho số đã lưu (FOC MANUAL 20 → 18)', () => {
    expect(supplierChangeDiff(dining, 15, { costQuantity: 18, occurrenceCount: 1 })).toMatchObject({
      costQuantity: 18,
      newLineCost: 270,
      oldLineCost: 180,
    });
  });
  it('draftCostBasis đọc ô chưa lưu của hàng so sánh', () => {
    const row = { quantity: 21, supplierFocQuantity: 1, costQuantity: 20, occurrenceCount: 1 } as Item;
    expect(draftCostBasis(row, {})).toEqual({ costQuantity: 20, occurrenceCount: 1 });
    expect(draftCostBasis(row, { costQuantity: '18' })).toEqual({ costQuantity: 18, occurrenceCount: 1 });
    expect(draftCostBasis(row, { quantity: '31', occurrenceCount: '2' })).toEqual({
      costQuantity: 30,
      occurrenceCount: 2,
    });
    expect(draftCostBasis(row, { supplierFocQuantity: '3' }).costQuantity).toBe(18);
  });
});

describe('comparison supplier change', () => {
  it('uses new source, conversion and unit instead of old values', () => {
    expect(supplierChangePatch(detail, item, {}, selected, '999', '115', 'PAX')).toMatchObject({
      resource: selected.resource,
      name: 'Khách sạn mới',
      servicePriceId: 286,
      sourceCurrencyCode: 'VND',
      sourceUnitPrice: 2600000,
      conversionRate: 1 / 26000,
      baseCostUnitPrice: 100,
      unitPrice: 115,
      unit: 'ROOM',
      priceSource: 'REPOSITORY',
      dayNumber: 2,
    });
  });
  it('keeps quantity edits and notes when changing source', () => {
    expect(
      supplierChangePatch(
        detail,
        item,
        { quantity: '12', supplierFocQuantity: '1', description: 'Ghi chú' },
        selected,
        '100',
        '115',
        'ROOM',
      ),
    ).toMatchObject({
      quantity: 12,
      supplierFocQuantity: 1,
      costQuantity: 11,
      saleQuantity: 12,
      description: 'Ghi chú',
    });
  });
  it('resets repository reference for new manual price', () => {
    expect(
      supplierChangePatch(detail, item, {}, { ...selected, price: null }, '80', '92', 'Phòng'),
    ).toMatchObject({
      servicePriceId: null,
      priceSource: 'ESTIMATE',
      baseCostUnitPrice: 80,
      sourceUnitPrice: 80,
      sourceCurrencyCode: 'USD',
      conversionRate: 1,
      unit: 'Phòng',
      unitPrice: 92,
    });
  });
  it('does not copy untouched quantities or memberships into a partial update', () => {
    const patch = supplierChangePatch(detail, item, {}, selected, '100', '115', 'ROOM');
    expect(patch).not.toHaveProperty('optionIds');
    expect(patch).not.toHaveProperty('quantity');
    expect(patch).not.toHaveProperty('occurrenceCount');
  });
  it('rejects incomplete selection, wrong category and missing new prices', () => {
    expect(() => supplierChangePatch(detail, item, {}, null, '80', '92', 'ROOM')).toThrow();
    expect(() =>
      supplierChangePatch(
        detail,
        item,
        {},
        { ...selected, resource: { category: 'DINING', id: 1 } },
        '80',
        '92',
        'MEAL',
      ),
    ).toThrow();
    expect(() =>
      supplierChangePatch(detail, item, {}, { ...selected, price: null }, '', '92', 'ROOM'),
    ).toThrow();
    expect(() => supplierChangePatch(detail, item, {}, selected, '100', '-1', 'ROOM')).toThrow();
  });
  it('rejects unsupported currency', () => {
    expect(() =>
      supplierChangePatch(
        detail,
        item,
        {},
        { ...selected, price: { ...selected.price!, currencyCode: 'EUR' } },
        '100',
        '115',
        'ROOM',
      ),
    ).toThrow('tiền tệ');
  });
});
