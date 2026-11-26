import { describe, expect, it } from 'vitest';
import { guestError, initialValues, sanitizeGuests } from './tour-request-form';

describe('kiểm tra số khách (gộp PR #166)', () => {
  const v = (adultCount: string, childCount = '') => ({ ...initialValues(), adultCount, childCount });

  it('cần ít nhất 1 khách, mỗi loại tối đa 100', () => {
    expect(guestError(v(''))).toBe('Nhập ít nhất một khách.');
    expect(guestError(v('30', '2'))).toBeUndefined();
    expect(guestError(v('100', '100'))).toBeUndefined();
    expect(guestError(v('101'))).toBe('Số người lớn và trẻ em tối đa 100 mỗi loại.');
  });

  it('ô số khách chỉ giữ chữ số và chặn ở 100', () => {
    expect(sanitizeGuests('3a0')).toBe('30');
    expect(sanitizeGuests('250')).toBe('100');
    expect(sanitizeGuests('')).toBe('');
  });
});
