import { describe, expect, it } from 'vitest';
import { QUOTES, quoteIndexFor } from './quotes';

describe('quoteIndexFor', () => {
  it('cố định trong ngày, đổi sang câu kế tiếp vào ngày sau', () => {
    const a = quoteIndexFor('2026-12-08');
    expect(quoteIndexFor('2026-12-08')).toBe(a);
    expect(quoteIndexFor('2026-12-09')).toBe((a + 1) % QUOTES.length);
  });
  it('luôn nằm trong danh sách', () => {
    for (const d of ['2026-01-01', '2026-12-31', '2028-02-29']) {
      expect(quoteIndexFor(d)).toBeGreaterThanOrEqual(0);
      expect(quoteIndexFor(d)).toBeLessThan(QUOTES.length);
    }
  });
});
