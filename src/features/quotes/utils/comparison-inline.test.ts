import { describe, expect, it } from 'vitest';
import type { BackendQuotationItem as Item } from '../services/quotation-detail.api';
import { inlineItemPatch, inlineRowKey, isInlineDraftVersion } from './comparison-inline';

const item = {
  quantity: 21,
  supplierFocQuantity: 1,
  costQuantity: 20,
  saleQuantity: 21,
  unit: 'MEAL',
  priceSource: 'ESTIMATE',
  costUnitPrice: 12,
} as Item;
describe('inline comparison patch', () => {
  it('only sends touched fields, preserving unrelated server values', () => {
    expect(inlineItemPatch(item, { description: ' Ghi chú mới ' }, 'USD')).toEqual({
      description: 'Ghi chú mới',
    });
  });
  it('updates cost and sale quantities consistently when changing quantity', () => {
    expect(inlineItemPatch(item, { quantity: '25' }, 'USD')).toEqual({
      quantity: 25,
      costQuantity: 24,
      saleQuantity: 25,
    });
  });
  it('respects explicit cost/sale quantities', () => {
    expect(inlineItemPatch(item, { quantity: '25', costQuantity: '20', saleQuantity: '23' }, 'USD')).toEqual({
      quantity: 25,
      costQuantity: 20,
      saleQuantity: 23,
    });
  });
  it('normalizes manual source when changing cost', () => {
    // Ô "Giá vốn" của dòng ước tính là giá vốn gốc (trước quy tắc).
    expect(inlineItemPatch(item, { costUnitPrice: '15' }, 'USD')).toMatchObject({
      baseCostUnitPrice: 15,
      sourceUnitPrice: 15,
      sourceCurrencyCode: 'USD',
      conversionRate: 1,
      servicePriceId: null,
      priceSource: 'ESTIMATE',
    });
  });
  it('does not override repository cost or unit but allows selling price', () => {
    const repository = { ...item, priceSource: 'REPOSITORY' } as Item;
    expect(() => inlineItemPatch(repository, { costUnitPrice: '15' }, 'USD')).toThrow('Kho giá');
    expect(() => inlineItemPatch(repository, { unit: 'ROOM' }, 'USD')).toThrow('Kho giá');
    expect(inlineItemPatch(repository, { unitPrice: '18.5' }, 'USD')).toEqual({ unitPrice: 18.5 });
  });
  it.each([
    { quantity: '' },
    { quantity: '0' },
    { occurrenceCount: '-1' },
    { unitPrice: 'abc' },
    { costQuantity: '-1' },
    { name: ' ' },
    { unit: ' ' },
    { supplierFocQuantity: '22' },
  ])('rejects invalid values %j', (draft) => {
    expect(() => inlineItemPatch(item, draft, 'USD')).toThrow();
  });
  it('allows zero prices and empty notes', () => {
    expect(inlineItemPatch(item, { unitPrice: '0', description: '' }, 'USD')).toEqual({
      unitPrice: 0,
      description: null,
    });
  });
  it('isolates drafts by version and only permits unsent drafts', () => {
    expect(inlineRowKey(191, 25)).not.toBe(inlineRowKey(192, 25));
    expect(isInlineDraftVersion({ status: 'DRAFT', sentAt: null })).toBe(true);
    expect(isInlineDraftVersion({ status: 'READY', sentAt: null })).toBe(true);
    expect(isInlineDraftVersion({ status: 'DRAFT', sentAt: '2026-11-21' })).toBe(false);
    expect(isInlineDraftVersion({ status: 'CONFIRMED', sentAt: null })).toBe(false);
  });
});
