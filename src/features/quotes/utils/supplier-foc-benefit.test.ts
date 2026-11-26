import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { supplierFocBenefit } from './supplier-foc-benefit';

const item = (over: Partial<BackendQuotationDetail['items'][number]>) =>
  ({
    id: 1,
    quantity: 16,
    saleQuantity: 15,
    occurrenceCount: 1,
    unitPrice: 110,
    isApplied: true,
    ...over,
  }) as BackendQuotationDetail['items'][number];

const detail = (over: Partial<BackendQuotationDetail>) =>
  ({ supplierFocToCustomer: true, options: [], items: [item({})], ...over }) as BackendQuotationDetail;

describe('supplierFocBenefit', () => {
  it('cộng (SL − SL tính bán) × số lần × giá bán của dòng đang cộng vào tổng', () => {
    expect(supplierFocBenefit(detail({}))).toBe(110);
    expect(
      supplierFocBenefit(detail({ items: [item({ quantity: 32, saleQuantity: 30, occurrenceCount: 2 })] })),
    ).toBe(440);
  });

  it('tắt tuỳ chọn hoặc BE cũ chưa có trường → 0', () => {
    expect(supplierFocBenefit(detail({ supplierFocToCustomer: false }))).toBe(0);
    expect(supplierFocBenefit(detail({ supplierFocToCustomer: undefined }))).toBe(0);
  });

  it('bỏ dòng chưa cộng vào tổng và dòng ngoài phương án đang chọn', () => {
    const items = [item({ id: 1 }), item({ id: 2, isApplied: false }), item({ id: 3, unitPrice: 50 })];
    const options = [
      { id: 9, code: 'A', isSelected: true, itemIds: [1, 2] },
      { id: 10, code: 'B', isSelected: false, itemIds: [3] },
    ] as BackendQuotationDetail['options'];
    expect(supplierFocBenefit(detail({ items, options }))).toBe(110);
  });
});
