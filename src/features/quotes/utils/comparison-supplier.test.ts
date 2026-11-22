import { describe, expect, it } from 'vitest';
import { supplierChangePatch } from './comparison-supplier';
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
