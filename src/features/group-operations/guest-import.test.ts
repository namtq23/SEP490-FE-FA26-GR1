import { describe, it, expect } from 'vitest';
import { guestHeaders, fullGuestHeaders, parseGuestGrid } from './guest-import';
import { guestExtraFields } from './guest-import-fields';
describe('Visa guest spreadsheet import', () => {
  it('imports every extended visa and tour field without marking imported records verified', () => {
    const row: string[] = fullGuestHeaders.map(() => '');
    row[0] = 'LI WEI';
    row[1] = 'CHN';
    for (const f of guestExtraFields)
      row[fullGuestHeaders.indexOf(f.label)] =
        f.options?.[0][1] ??
        (f.type === 'date'
          ? '2026-12-10'
          : f.type === 'email'
            ? 'demo@example.invalid'
            : f.type === 'number'
              ? '1200'
              : 'Demo ' + f.key);
    const guest = parseGuestGrid([fullGuestHeaders, row])[0]!;
    for (const f of guestExtraFields)
      expect(guest.profile[f.key]).toBe(f.options?.[0][0] ?? row[fullGuestHeaders.indexOf(f.label)]);
    expect(guest.profile.verification).toBe('');
    expect(guest.profile.foodAllergies).toBe('Demo foodAllergies');
  });
  it('rejects duplicate columns and invalid extended values before submitting', () => {
    expect(() =>
      parseGuestGrid([
        [...guestHeaders, 'Email', 'Email'],
        ['A', 'TW'],
      ]),
    ).toThrow('trùng');
    const email = guestExtraFields.find((f) => f.key === 'registrationEmail')!.label;
    expect(() =>
      parseGuestGrid([
        [...guestHeaders, email],
        ['A', 'TW', '', '', '', '', '', '', '', 'bad-email'],
      ]),
    ).toThrow('email');
    const date = guestExtraFields.find((f) => f.key === 'entryDate')!.label;
    expect(() =>
      parseGuestGrid([
        [...guestHeaders, date],
        ['A', 'TW', '', '', '', '', '', '', '', '31/02/2026'],
      ]),
    ).toThrow('ngày');
  });
  it('keeps incomplete records and text passport numbers for visa staff', () => {
    const rows = parseGuestGrid([
      guestHeaders,
      ['Khách giả', 'TW', '', '', '00123', '', '', 'Có', 'Thiếu hồ sơ'],
    ]);
    expect(rows[0]).toMatchObject({ needsVisa: true, profile: { passportNumber: '00123', dateOfBirth: '' } });
  });
  it('reads dates and respects guests not needing visa', () => {
    const rows = parseGuestGrid([
      guestHeaders,
      ['Khách giả', 'VN', '20/03/1995', 'F', 'X', '2023-01-10', '2033-01-10', 'Không'],
    ]);
    expect(rows[0]).toMatchObject({ needsVisa: false, profile: { dateOfBirth: '1995-03-20' } });
  });
  it('rejects missing headers, invalid dates, invalid sex and empty file', () => {
    expect(() => parseGuestGrid([['Tên']])).toThrow();
    expect(() => parseGuestGrid([guestHeaders])).toThrow();
    expect(() => parseGuestGrid([guestHeaders, ['A', 'TW', '31/02/2000']])).toThrow('ngày');
    expect(() => parseGuestGrid([guestHeaders, ['A', 'TW', '', 'male']])).toThrow('giới tính');
  });
});
