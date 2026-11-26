import { describe, it, expect } from 'vitest';
import { guestExportRow } from './guest-export';
import { fullGuestHeaders, parseGuestGrid } from './guest-import';
describe('guest export', () => {
  it('roundtrips personal, visa and tour text without treating formula-like text as formulas', () => {
    const row = guestExportRow({
      id: 1,
      fullName: 'DEMO GUEST',
      nationality: 'TW',
      needsVisa: false,
      visaStatus: 'MISSING',
      documentNote: '=DEMO & <guest>\nLine2',
      profile: {
        passportNumber: '00123456',
        registrationEmail: 'demo@example.invalid',
        visaEntryType: 'MULTIPLE',
        foodAllergies: 'Đậu phộng',
        roomPreference: 'Twin',
        verification: 'CHECKED',
      },
    });
    expect(row).toHaveLength(fullGuestHeaders.length);
    const g = parseGuestGrid([fullGuestHeaders, row])[0]!;
    expect(g.fullName).toBe('DEMO GUEST');
    // Chuỗi giống công thức Excel ở ô chữ phải giữ nguyên là chữ, không thành công thức.
    expect(g.documentNote).toBe('=DEMO & <guest>\nLine2');
    expect(g.needsVisa).toBe(false);
    expect(g.profile).toMatchObject({
      passportNumber: '00123456',
      visaEntryType: 'MULTIPLE',
      foodAllergies: 'Đậu phộng',
      roomPreference: 'Twin',
      verification: '',
    });
  });
});
