import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatDateTime, formatMoney, localDateOf } from './format';

describe('formatDate', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Ho_Chi_Minh');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('ngày thuần không lệch múi giờ', () => {
    expect(formatDate('2026-12-10')).toBe('10/12/2026');
    expect(localDateOf('2026-12-10')).toBe('2026-12-10');
  });

  it('mốc có giờ lấy ngày theo giờ máy (0–7h giờ VN không lùi một ngày)', () => {
    // 05/10 19:30Z = 06/10 02:30 giờ VN
    expect(formatDate('2026-10-05T19:30:00.000Z')).toBe('06/10/2026');
    expect(formatDateTime('2026-10-05T19:30:00.000Z')).toBe('06/10/2026 02:30');
  });

  it('rỗng → chuỗi rỗng', () => {
    expect(formatDate(undefined)).toBe('');
    expect(formatDate(null)).toBe('');
  });
});

describe('formatMoney', () => {
  it('VND không lẻ, USD 2 số lẻ, số âm có dấu −', () => {
    expect(formatMoney(4_250_000, 'VND')).toBe('4.250.000 ₫');
    expect(formatMoney(-507.5, 'USD')).toBe('−507,50 US$');
  });
});
