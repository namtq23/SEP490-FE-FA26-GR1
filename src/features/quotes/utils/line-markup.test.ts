import { describe, expect, it } from 'vitest';
import { computeQuotation } from './pricing';
import { ctxWith, makeItem, makeQuote, WEEKEND_RULE, hotel } from './pricing.fixtures';
import { applyEdits } from './draft-ops';

describe('seller line markup', () => {
  it('tính dòng theo markup riêng và chỉ cập nhật dòng đang sửa', () => {
    const quote = makeQuote([makeItem({ id: 'edited', quantity: 2 }), makeItem({ id: 'other' })]);
    const updated = applyEdits(quote, {
      header: {},
      items: { edited: { markupPct: 25, quotedUnitUsd: null } },
    });
    const calc = computeQuotation(updated, ctxWith());
    expect(calc.items.find((i) => i.itemId === 'edited')?.quotedUnitUsd).toBe(12.5);
    expect(calc.items.find((i) => i.itemId === 'edited')?.subtotalUsd).toBe(25);
    expect(calc.items.find((i) => i.itemId === 'other')?.quotedUnitUsd).toBe(11.5);
  });

  it('markup 0 hợp lệ, bỏ giá bán sửa tay và áp lên giá vốn sau phụ thu', () => {
    const quote = makeQuote([hotel('weekend', 2_600_000, { markupPct: 0 })], { departureDate: '2026-12-12' });
    const [line] = computeQuotation(quote, ctxWith([WEEKEND_RULE])).items;
    expect(line.adjustedCostUnitUsd).toBe(115);
    expect(line.quotedUnitUsd).toBe(115);
    expect(line.markupPct).toBe(0);
  });

  it('giữ giá bán sửa tay, trả về markup mặc định khi xóa markup dòng', () => {
    const quote = makeQuote([makeItem({ id: 'line', markupPct: 25, quotedUnitUsd: 14 })]);
    expect(computeQuotation(quote, ctxWith()).items[0].quotedUnitUsd).toBe(14);
    const reset = applyEdits(quote, {
      header: {},
      items: { line: { markupPct: null, quotedUnitUsd: null } },
    });
    expect(computeQuotation(reset, ctxWith()).items[0].quotedUnitUsd).toBe(11.5);
  });
});
