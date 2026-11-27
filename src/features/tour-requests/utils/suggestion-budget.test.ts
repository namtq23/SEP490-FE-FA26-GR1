import { describe, expect, it } from 'vitest';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';
import { arrangeSuggestions, budgetSide, countBySide } from './suggestion-budget';

const cand = (rank: number, price: number | null, gap: number | null, missing = 0): SuggestionCandidate => ({
  tourId: rank,
  name: `Tour ${rank}`,
  kind: 'TEMPLATE',
  rank,
  score: 1 - rank / 10,
  scoreParts: { area: 1, days: 1, stars: 1, market: 1, semantic: 1 },
  estimate:
    price === null
      ? null
      : {
          pricePerPerson: price,
          currency: 'USD',
          paying: 10,
          foc: 0,
          missingPriceCount: missing,
          withinBudget: gap === null ? null : gap <= 0,
          budgetGap: gap,
        },
  reason: null,
  differences: [],
  confirmedCount: 0,
});

describe('budgetSide', () => {
  it('bằng ngân sách tính là ≤', () => expect(budgetSide(cand(1, 500, 0))).toBe('under'));
  it('thấp hơn là ≤, cao hơn là >', () => {
    expect(budgetSide(cand(1, 450, -50))).toBe('under');
    expect(budgetSide(cand(1, 550, 50))).toBe('over');
  });
  it('thiếu giá: vượt vẫn chắc chắn vượt, còn ≤ thì chưa kết luận', () => {
    expect(budgetSide(cand(1, 550, 50, 2))).toBe('over');
    expect(budgetSide(cand(1, 450, -50, 2))).toBe('unknown');
  });
  it('không có ngân sách hoặc không ước tính được giá', () => {
    expect(budgetSide(cand(1, 500, null))).toBe('unknown');
    expect(budgetSide(cand(1, null, null))).toBe('unknown');
  });
});

describe('arrangeSuggestions', () => {
  const list = [cand(1, 600, 100), cand(2, 400, -100), cand(3, null, null), cand(4, 500, 0)];
  it('đếm theo phía ngân sách', () =>
    expect(countBySide(list)).toEqual({ all: 4, under: 2, over: 1, unknown: 1 }));
  it('lọc ≤ ngân sách giữ thứ hạng', () =>
    expect(arrangeSuggestions(list, 'under', 'score').map((c) => c.rank)).toEqual([2, 4]));
  it('sắp giá tăng/giảm, chuyến chưa có giá xuống cuối', () => {
    expect(arrangeSuggestions(list, 'all', 'price-asc').map((c) => c.rank)).toEqual([2, 4, 1, 3]);
    expect(arrangeSuggestions(list, 'all', 'price-desc').map((c) => c.rank)).toEqual([1, 4, 2, 3]);
  });
});
