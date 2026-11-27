import { describe, expect, it } from 'vitest';
import { defaultTourQuoteUnit } from './tour-quote-units';

describe('defaultTourQuoteUnit', () => {
  it('forces fixed labels for DINING/ATTRACTION/ACCOMMODATION regardless of savedUnit', () => {
    expect(defaultTourQuoteUnit('DINING', 'ROOM')).toBe('Suất');
    expect(defaultTourQuoteUnit('ATTRACTION', 'ROOM')).toBe('Vé');
    expect(defaultTourQuoteUnit('ACCOMMODATION', 'TICKET')).toBe('Phòng');
  });

  it('maps a known savedUnit code (case-insensitive) to its Vietnamese label', () => {
    expect(defaultTourQuoteUnit('TRANSPORT', 'vehicle')).toBe('Xe');
    expect(defaultTourQuoteUnit('VISA', 'PAX')).toBe('Khách');
    expect(defaultTourQuoteUnit(null, 'trip')).toBe('Chuyến');
  });

  it('returns the raw savedUnit trimmed when it is not a known code', () => {
    expect(defaultTourQuoteUnit('TRANSPORT', '  Container  ')).toBe('Container');
  });

  it('falls back to category default when savedUnit is null/empty', () => {
    expect(defaultTourQuoteUnit('TRANSPORT', null)).toBe('Chuyến');
    expect(defaultTourQuoteUnit('VISA', '   ')).toBe('Khách');
  });

  it('returns empty string when both category and savedUnit are missing', () => {
    expect(defaultTourQuoteUnit(null, null)).toBe('');
    expect(defaultTourQuoteUnit(null, '')).toBe('');
  });
});
