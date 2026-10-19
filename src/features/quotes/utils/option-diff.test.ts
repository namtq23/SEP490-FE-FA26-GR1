import { describe, expect, it } from 'vitest';
import { bestOptions, buildOptionDiff } from './option-diff';
import { migrateQuotation, type LegacyQuotation } from './option-migration';
import { computeQuotation } from './pricing';
import { ctxWith, hotel, makeItem, makeQuote } from './pricing.fixtures';

const itinerary = [1, 2].map((dayNo) => ({ dayNo, title: `Ngày ${dayNo}` }));

/** Ngày 1: xe (chung) + ăn tối A/B + KS A/B; Ngày 2: KS chỉ A (B dùng chung). */
function quote() {
  return makeQuote(
    [
      makeItem({ id: 'bus', serviceType: 'vehicle', quantity: 1, sortOrder: 1 }),
      makeItem({ id: 'dinA', quantity: 21, sortOrder: 2 }),
      makeItem({
        id: 'dinB',
        quantity: 21,
        sortOrder: 5,
        option: 'B',
        slotId: 'dinA',
        snapshot: {
          currency: 'USD',
          net: 15,
          focPolicy: null,
          singleSupplement: null,
          extraKmPrice: null,
          capturedAt: '',
        },
      }),
      hotel('icA', 3_068_000, { dayNo: 1, sortOrder: 3 }),
      hotel('novB', 2_080_000, { dayNo: 1, sortOrder: 4, option: 'B' }),
      hotel('mtA', 1_612_000, { dayNo: 2, sortOrder: 6 }),
    ],
    { itinerary, days: 2, nights: 2 },
  );
}

describe('So sánh phương án (CAP-22)', () => {
  it('chỉ dòng khác nhau được đánh dấu; dòng giống dùng chung', () => {
    const q = quote();
    const diff = buildOptionDiff(q, computeQuotation(q, ctxWith()));
    expect(diff.codes).toEqual(['A', 'B']);
    expect(diff.diffCount).toBe(2);
    const day1 = diff.days[0].rows;
    expect(day1.map((r) => [r.key, r.differs])).toEqual([
      ['bus', false],
      ['dinA', true],
      ['night-1', true],
    ]);
    expect(day1[1].cells.B!.items.map((i) => i.id)).toEqual(['dinB']);
    expect(day1[1].cells.B!.costUsd).toBe(315);
    const day2 = diff.days[1].rows[0];
    expect(day2.differs).toBe(false);
    expect(day2.cells.B).toMatchObject({ shared: true });
  });

  it('đánh dấu phương án lãi cao nhất và giá thấp nhất', () => {
    const calc = computeQuotation(quote(), ctxWith());
    const best = bestOptions(calc.options);
    const [a, b] = calc.options;
    expect(best.price).toBe(a.pricePerPaxUsd <= b.pricePerPaxUsd ? 'A' : 'B');
    expect(best.margin).toBe(a.marginPct >= b.marginPct ? 'A' : 'B');
    expect(bestOptions([a])).toEqual({});
  });
});

describe('Chuyển dữ liệu phương án KS cũ → phương án tour', () => {
  const legacy = {
    ...makeQuote([]),
    options: undefined,
    hotelOptions: [{ code: 'A' }, { code: 'B' }, { code: 'C' }],
    selectedOption: 'B',
    items: [
      { ...hotel('a', 2_600_000, { dayNo: 1 }), hotelOption: 'A' },
      { ...hotel('b', 3_900_000, { dayNo: 1 }), hotelOption: 'B' },
      makeItem({ id: 'dinner', quantity: 21 }),
    ],
  } as unknown as LegacyQuotation;

  it('KS B giữ mã, KS A thành dòng gốc; phương án rỗng chưa đặt tên bị bỏ; tổng không đổi', () => {
    const q = migrateQuotation(legacy);
    expect(q.items.map((i) => i.option)).toEqual([undefined, 'B', undefined]);
    expect(q.items.some((i) => 'hotelOption' in i)).toBe(false);
    expect(q.options.map((o) => o.code)).toEqual(['A', 'B']);
    expect(q.selectedOption).toBe('B');
    const calc = computeQuotation(q, ctxWith());
    expect(calc.validOptionCount).toBe(2);
    expect(calc.options.find((o) => o.code === 'B')!.totalCostUsd).toBe(11 * 150 + 210);
    expect(migrateQuotation(q as LegacyQuotation)).toEqual(q);
  });
});
