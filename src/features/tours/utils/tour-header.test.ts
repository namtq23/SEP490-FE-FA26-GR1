import { describe, expect, it } from 'vitest';
import { nightsLabel, validateTourHeader } from './tour-header';

const ok = { name: 'Huế 3N2Đ', daysText: '3', description: '' };

describe('validateTourHeader', () => {
  it('accepts a valid header', () => {
    expect(validateTourHeader(ok)).toEqual({});
  });
  it('requires a name and caps lengths', () => {
    expect(validateTourHeader({ ...ok, name: '   ' }).name).toBe('Nhập tên chương trình.');
    expect(validateTourHeader({ ...ok, name: 'x'.repeat(256) }).name).toMatch('255');
    expect(validateTourHeader({ ...ok, description: 'x'.repeat(2001) }).description).toMatch('2000');
  });
  it('explains each day-count problem', () => {
    expect(validateTourHeader({ ...ok, daysText: '' }).days).toBe('Nhập số ngày.');
    expect(validateTourHeader({ ...ok, daysText: '2.5' }).days).toBe('Số ngày phải là số nguyên.');
    expect(validateTourHeader({ ...ok, daysText: '0' }).days).toBe('Tối thiểu 1 ngày.');
    expect(validateTourHeader({ ...ok, daysText: '61' }).days).toBe('Tối đa 60 ngày.');
  });
  it('labels days and nights', () => {
    expect(nightsLabel(3)).toBe('3N2Đ');
    expect(nightsLabel(1)).toBe('1N0Đ');
  });
});
