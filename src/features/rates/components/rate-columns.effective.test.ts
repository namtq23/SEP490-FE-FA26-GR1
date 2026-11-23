import { describe, expect, it } from 'vitest';
import type { EffectiveRate } from '../services/rate-effective.api';
import { rateEntry } from '../utils/rate-fixtures';
import { rateColumns, type RateColumnContext } from './rate-columns';

const rate = (cellId: string, currency: string, effective: number): EffectiveRate => ({
  cellId,
  currency,
  net: effective,
  effective,
  adjustmentTotal: 0,
  adjustments: [],
  warnings: [],
});

function ctx(effective?: RateColumnContext['effective']): RateColumnContext {
  return {
    selected: [],
    onToggle: () => undefined,
    useDate: '2027-01-22',
    exchangeRate: 25000,
    segmentName: () => '',
    starTierName: () => '',
    showSegment: false,
    effective,
  };
}

const ids = (c: RateColumnContext) => rateColumns(c).map((col) => col.id);

describe('cột "Giá thực" của Kho giá (UC-K01)', () => {
  it('chỉ có khi đã có ngữ cảnh đoàn, và đứng ngay sau NET', () => {
    expect(ids(ctx())).not.toContain('effective');
    const withContext = ids(ctx({ map: new Map(), loading: false }));
    expect(withContext.indexOf('effective')).toBe(withContext.indexOf('net') + 1);
  });

  it('sắp xếp theo US$: VND quy đổi, ô chưa có kết quả xếp cuối', () => {
    const map = new Map([
      ['a', rate('a', 'USD', 105)],
      ['b', rate('b', 'VND', 2_500_000)], // = 100 US$
      ['c', rate('c', 'USD', 99)],
    ]);
    const column = rateColumns(ctx({ map, loading: false })).find((c) => c.id === 'effective') as unknown as {
      accessorFn: (e: ReturnType<typeof rateEntry>) => number;
    };
    const value = (id: string, currency: 'USD' | 'VND') => column.accessorFn(rateEntry(id, 1, { currency }));
    expect(value('a', 'USD')).toBe(105);
    expect(value('b', 'VND')).toBe(100);
    expect(value('c', 'USD')).toBe(99);
    expect(value('z', 'USD')).toBe(Number.POSITIVE_INFINITY);
    const order = ['a', 'b', 'c', 'z'].sort(
      (x, y) => value(x, x === 'b' ? 'VND' : 'USD') - value(y, y === 'b' ? 'VND' : 'USD'),
    );
    expect(order).toEqual(['c', 'b', 'a', 'z']);
  });
});
