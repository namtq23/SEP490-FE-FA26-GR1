import { describe, expect, it } from 'vitest';
import { RATE_VALIDITY_LABELS, rateValidity } from './rate-validity';

describe('Hiệu lực giá theo ngày sử dụng', () => {
  it('Còn hiệu lực / Sắp áp dụng / Hết hiệu lực', () => {
    expect(rateValidity('2026-10-01', '2026-12-19', '2026-12-10')).toBe('valid');
    expect(rateValidity('2026-10-01', '2026-12-19', '2026-12-19')).toBe('valid');
    expect(rateValidity('2026-12-20', '2027-02-15', '2026-12-10')).toBe('upcoming');
    expect(rateValidity('2025-10-01', '2025-12-19', '2026-12-10')).toBe('expired');
    expect(RATE_VALIDITY_LABELS.upcoming).toBe('Sắp áp dụng');
  });
});
