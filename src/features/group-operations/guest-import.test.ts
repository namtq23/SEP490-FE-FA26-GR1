import { describe, it, expect } from 'vitest';
import { guestHeaders, fullGuestHeaders, parseGuestGrid } from './guest-import';
import { guestExtraFields } from './guest-import-fields';
describe('Visa guest spreadsheet import', () => {
  it('imports every extended visa and tour field without marking imported records verified', () => {
    const row: string[] = fullGuestHeaders.map(() => '');
    row[0] = 'LI WEI';
    row[1] = 'CHN';
    const sample = (f: (typeof guestExtraFields)[number]) =>
      f.options?.[0][1] ??
      (f.type === 'date'
        ? '2026-12-10'
        : f.type === 'email'
          ? 'demo@example.invalid'
          : f.type === 'number'
            ? '1200'
            : f.type === 'tel'
              ? '+86 138 0000 0000'
              : f.key === 'previousNationality'
                ? 'TW'
                : 'Demo ' + f.key);
    for (const f of guestExtraFields) row[fullGuestHeaders.indexOf(f.label)] = sample(f);
    const guest = parseGuestGrid([fullGuestHeaders, row])[0]!;
    // CHN (mã 3 chữ trên MRZ hộ chiếu) → CN; họ/tên chuẩn hoá thành chữ in hoa.
    expect(guest).toMatchObject({ fullName: 'LI WEI', nationality: 'CN' });
    for (const f of guestExtraFields)
      expect(guest.profile[f.key]).toBe(
        f.options?.[0][0] ??
          (['surname', 'givenNames'].includes(f.key) ? sample(f).toUpperCase() : sample(f)),
      );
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
      ['Khách giả', 'TW', '', '', '00 123 456', '', '', 'Có', 'Thiếu hồ sơ'],
    ]);
    // Tên có dấu → Latin in hoa; số hộ chiếu giữ số 0 đầu, bỏ khoảng trắng.
    expect(rows[0]).toMatchObject({
      fullName: 'KHACH GIA',
      needsVisa: true,
      profile: { passportNumber: '00123456', dateOfBirth: '' },
    });
  });
  it('reads dates and respects guests not needing visa', () => {
    const rows = parseGuestGrid([
      guestHeaders,
      ['Khách giả', 'Việt Nam', '20/03/1995', 'F', 'X1234567', '2023-01-10', '2033-01-10', 'Không'],
    ]);
    expect(rows[0]).toMatchObject({
      nationality: 'VN',
      needsVisa: false,
      profile: { dateOfBirth: '1995-03-20' },
    });
  });
  it('rejects unknown nationality, Chinese-character names and malformed passport or phone', () => {
    expect(() => parseGuestGrid([guestHeaders, ['A', 'Hà Nội']])).toThrow('quốc tịch "Hà Nội"');
    expect(() => parseGuestGrid([guestHeaders, ['张伟', 'CN']])).toThrow('Latin');
    expect(() => parseGuestGrid([guestHeaders, ['A', 'CN', '', '', 'E12']])).toThrow('Số hộ chiếu');
    const phone = guestExtraFields.find((f) => f.key === 'contactPhone')!.label;
    expect(() =>
      parseGuestGrid([
        [...guestHeaders, phone],
        ['A', 'CN', '', '', '', '', '', '', '', 'goi zalo'],
      ]),
    ).toThrow('điện thoại');
  });
  it('rejects missing headers, invalid dates, invalid sex and empty file', () => {
    expect(() => parseGuestGrid([['Tên']])).toThrow();
    expect(() => parseGuestGrid([guestHeaders])).toThrow();
    expect(() => parseGuestGrid([guestHeaders, ['A', 'TW', '31/02/2000']])).toThrow('ngày');
    expect(() => parseGuestGrid([guestHeaders, ['A', 'TW', '', 'male']])).toThrow('giới tính');
  });
});
