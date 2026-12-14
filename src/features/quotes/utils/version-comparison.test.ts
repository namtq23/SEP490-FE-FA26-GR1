import { describe, expect, it } from 'vitest';
import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../services/quotation-detail.api';
import { compareQuotationVersions, compareQuotationHeaders } from './version-comparison';

const item = (overrides: Partial<Item> = {}): Item => ({
  id: 1,
  itemOrder: 1,
  name: 'Phòng Deluxe',
  description: null,
  dayNumber: 1,
  serviceCategory: 'HOTEL',
  supplierId: 1,
  supplierName: 'Khách sạn A',
  quantity: 10,
  unit: 'ROOM',
  occurrenceCount: 1,
  supplierFocQuantity: 0,
  costQuantity: 10,
  saleQuantity: 10,
  costUnitPrice: 90,
  unitPrice: 100,
  costTotalAmount: 900,
  totalAmount: 1000,
  priceSource: 'REPOSITORY',
  servicePriceId: 5,
  isApplied: true,
  optionIds: [],
  ...overrides,
});
const detail = (items: Item[], overrides: Partial<Detail> = {}): Detail =>
  ({ quotationNumber: 'BG-01', items, options: [], ...overrides }) as Detail;
describe('quotation version comparison', () => {
  it('ignores cloned quotation and tour item IDs', () => {
    const rows = compareQuotationVersions(
      detail([item({ id: 1, tourItemId: 2 })]),
      detail([item({ id: 80, tourItemId: 90 })]),
    );
    expect(rows[0].kind).toBe('unchanged');
  });
  it('E1-06: đổi số phòng đơn (kể cả phụ thu NET bằng 0) là thay đổi', () => {
    const [row] = compareQuotationVersions(
      detail([item({ singleRoomCount: 0, singleSupplementTotal: 0 })]),
      detail([item({ singleRoomCount: 1, singleSupplementTotal: 0 })]),
    );
    expect(row.kind).toBe('changed');
    expect(row.fields.find((f) => f.key === 'singleRoomCount')).toMatchObject({ before: 0, after: 1, changed: true });
  });
  it('detects quantity and price changes', () => {
    const row = compareQuotationVersions(
      detail([item()]),
      detail([item({ quantity: 12, unitPrice: 110 })]),
    )[0];
    expect(row.kind).toBe('changed');
    expect(row.fields.filter((f) => f.changed).map((f) => f.key)).toEqual(['quantity', 'unitPrice']);
  });
  it('keeps added and removed services separate when day and category differ', () => {
    const rows = compareQuotationVersions(
      detail([item()]),
      detail([item({ dayNumber: 2, name: 'Vé tham quan', serviceCategory: 'ATTRACTION' })]),
    );
    expect(rows.map((r) => r.kind)).toEqual(['removed', 'added']);
  });
  it('marks positional replacements as uncertain', () => {
    const row = compareQuotationVersions(
      detail([item()]),
      detail([item({ name: 'Phòng Superior', servicePriceId: 6 })]),
    )[0];
    expect(row).toMatchObject({ matching: 'position', kind: 'changed' });
  });
  it('detects movement between days by unique service name', () => {
    const row = compareQuotationVersions(detail([item()]), detail([item({ dayNumber: 2 })]))[0];
    expect(row.matching).toBe('name');
    expect(row.fields.find((f) => f.key === 'dayNumber')?.changed).toBe(true);
  });
  it('pairs duplicate names deterministically and flags ambiguity', () => {
    const rows = compareQuotationVersions(
      detail([item(), item({ id: 2, itemOrder: 2 })]),
      detail([item({ id: 3, itemOrder: 2 }), item({ id: 4 })]),
    );
    expect(rows.map((r) => r.after?.id)).toEqual([4, 3]);
    expect(rows.every((r) => r.matching === 'position')).toBe(true);
  });
  it('compares option membership by code rather than copied IDs', () => {
    const option = {
      id: 1,
      code: 'A',
      name: 'Cao cấp',
      isSelected: true,
      itemIds: [1],
      totalCostAmount: 900,
      totalAmount: 1000,
      pricePerPerson: 50,
    };
    const rows = compareQuotationVersions(
      detail([item({ optionIds: [1] })], { options: [option] }),
      detail([item({ optionIds: [8] })], { options: [{ ...option, id: 8 }] }),
    );
    expect(rows[0].kind).toBe('unchanged');
  });
  it('rejects unrelated quotation families', () => {
    expect(() => compareQuotationVersions(detail([]), detail([], { quotationNumber: 'BG-02' }))).toThrow();
  });
  it('reports changed header values and ignores floating point noise', () => {
    expect(
      compareQuotationHeaders(
        detail([], { exchangeRate: 26000, payingGuestCount: 20 }),
        detail([], { exchangeRate: 26000.00000001, payingGuestCount: 22 }),
      ).map((f) => f.key),
    ).toEqual(['payingGuestCount']);
  });
  it('detects FOC mode, pricing rules, markup, and pricingDate changes (#108)', () => {
    const [row] = compareQuotationVersions(
      detail([
        item({
          focMode: 'AUTO',
          baseCostUnitPrice: 100,
          adjustmentCount: 0,
          salePriceMode: 'AUTO',
          markupPercent: 10,
        }),
      ]),
      detail([
        item({
          focMode: 'MANUAL',
          baseCostUnitPrice: 105,
          adjustmentCount: 2,
          salePriceMode: 'MANUAL',
          markupPercent: 15,
        }),
      ]),
    );
    expect(row.kind).toBe('changed');
    expect(row.fields.filter((f) => f.changed).map((f) => f.key)).toEqual([
      'focMode',
      'baseCostUnitPrice',
      'adjustmentCount',
      'salePriceMode',
      'markupPercent',
    ]);
    expect(
      compareQuotationHeaders(
        detail([], { pricingDate: '2026-10-01' }),
        detail([], { pricingDate: '2026-10-15' }),
      ).map((f) => f.key),
    ).toEqual(['pricingDate']);
  });
});
