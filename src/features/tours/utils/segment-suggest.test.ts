import { describe, expect, it } from 'vitest';
import { countryCodeOf } from '@/lib/places';
import { suggestSegment } from './segment-suggest';

const seg = (id: number, countries: string[], sortOrder = 1, disabled = false) => ({
  id,
  name: `S${id}`,
  countries,
  sortOrder,
  disabled,
});

describe('countryCodeOf', () => {
  it('reads Vietnamese, English, Chinese names and codes', () => {
    expect(countryCodeOf('Taiwan')).toBe('TW');
    expect(countryCodeOf('đài loan')).toBe('TW');
    expect(countryCodeOf('台湾')).toBe('TW');
    expect(countryCodeOf('tw')).toBe('TW');
    expect(countryCodeOf('Atlantis')).toBeNull();
    expect(countryCodeOf(null)).toBeNull();
  });
});

describe('suggestSegment', () => {
  it('picks the first enabled segment covering the partner country', () => {
    const list = [seg(1, ['VN']), seg(6, ['TW'], 2), seg(12, ['TW'], 1), seg(3, ['TW'], 0, true)];
    expect(suggestSegment('Taiwan', list)?.id).toBe(12);
  });
  it('returns null when the country is unknown or not covered', () => {
    expect(suggestSegment('Japan', [seg(1, ['TW'])])).toBeNull();
    expect(suggestSegment(null, [seg(1, ['TW'])])).toBeNull();
  });
});
