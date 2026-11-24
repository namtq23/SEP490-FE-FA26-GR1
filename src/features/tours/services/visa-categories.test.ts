import { describe, expect, it } from 'vitest';
import { PICKABLE_SERVICE_CATEGORIES, SERVICE_CATEGORIES, isVisaCategory } from './tours.types';

describe('UC-D09: visa removed from tour and quotation pickers', () => {
  it('offers every service category except visa', () => {
    expect(Object.keys(PICKABLE_SERVICE_CATEGORIES)).toEqual([
      'ACCOMMODATION',
      'TRANSPORT',
      'DINING',
      'ATTRACTION',
    ]);
  });

  it('still labels old visa lines', () => {
    expect(SERVICE_CATEGORIES.VISA).toBe('Visa');
    expect(isVisaCategory('VISA')).toBe(true);
    expect(isVisaCategory('DINING')).toBe(false);
    expect(isVisaCategory(null)).toBe(false);
  });
});
