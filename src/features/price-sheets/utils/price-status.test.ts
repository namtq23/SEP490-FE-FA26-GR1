import { describe, expect, it } from 'vitest';
import { PRICE_STATUS_LABELS, priceStatus } from './price-status';

const row = (over: Partial<{ isActive: boolean; validFrom: string; validTo: string }> = {}) => ({
  isActive: true,
  validFrom: '2026-01-01',
  validTo: '2026-12-31',
  ...over,
});

describe('priceStatus', () => {
  it('giá đã ngừng dùng luôn là lịch sử, dù còn trong hạn', () => {
    expect(priceStatus(row({ isActive: false }), '2026-06-01')).toBe('inactive');
  });

  it('phân biệt sắp áp dụng, còn hiệu lực và hết hiệu lực theo ngày', () => {
    expect(priceStatus(row(), '2025-12-31')).toBe('upcoming');
    expect(priceStatus(row(), '2026-01-01')).toBe('active');
    expect(priceStatus(row(), '2026-12-31')).toBe('active');
    expect(priceStatus(row(), '2027-01-01')).toBe('expired');
  });

  it('có nhãn tiếng Việt cho mọi trạng thái', () => {
    expect(PRICE_STATUS_LABELS.inactive).toBe('Đã ngừng dùng');
    expect(Object.keys(PRICE_STATUS_LABELS)).toHaveLength(4);
  });
});
