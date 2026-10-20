import { describe, expect, it } from 'vitest';
import { addressText } from './address-text';

const base = { countryCode: 'VN', placeId: 'p' };

describe('addressText', () => {
  it('joins the place name and its description', () => {
    expect(addressText({ ...base, label: 'Bãi Cháy', description: 'Hạ Long, Quảng Ninh' })).toBe(
      'Bãi Cháy, Hạ Long, Quảng Ninh',
    );
  });

  it('does not repeat the name when the description already starts with it', () => {
    expect(addressText({ ...base, label: 'Bangkok', description: 'Bangkok, Thái Lan' })).toBe(
      'Bangkok, Thái Lan',
    );
    expect(addressText({ ...base, label: 'Hà Nội', description: null })).toBe('Hà Nội');
  });
});
