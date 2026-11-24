import { describe, it, expect } from 'vitest';
import { guestExportRow } from './guest-export';
import { fullGuestHeaders, parseGuestGrid } from './guest-import';
describe('guest export', () => {
  it('roundtrips personal, visa and tour text without treating formula-like text as formulas', () => {
    const row = guestExportRow({
      id: 1,
      fullName: '=DEMO & <guest>',
      nationality: 'TW',
      needsVisa: false,
      visaStatus: 'MISSING',
      documentNote: 'Line1\nLine2',
      profile: {
        passportNumber: '00123',
        registrationEmail: 'demo@example.invalid',
        visaEntryType: 'MULTIPLE',
        foodAllergies: 'Đậu phộng',
        roomPreference: 'Twin',
        verification: 'CHECKED',
      },
    });
    expect(row).toHaveLength(fullGuestHeaders.length);
    const g = parseGuestGrid([fullGuestHeaders, row])[0]!;
    expect(g.fullName).toBe('=DEMO & <guest>');
    expect(g.needsVisa).toBe(false);
    expect(g.profile).toMatchObject({
      passportNumber: '00123',
      visaEntryType: 'MULTIPLE',
      foodAllergies: 'Đậu phộng',
      roomPreference: 'Twin',
      verification: '',
    });
  });
});
