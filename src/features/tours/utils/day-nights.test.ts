import { describe, expect, it } from 'vitest';
import { parseNights } from '../utils/day-nights';

describe('parseNights', () => {
  it('rỗng là 0, số nguyên 0–60 hợp lệ', () => {
    expect(parseNights('')).toBe(0);
    expect(parseNights('  ')).toBe(0);
    expect(parseNights('0')).toBe(0);
    expect(parseNights('2')).toBe(2);
    expect(parseNights('60')).toBe(60);
  });

  it.each(['-1', '61', '1.5', 'abc', '1e3'])('từ chối: %s', (v) => {
    expect(parseNights(v)).toBeNull();
  });
});
