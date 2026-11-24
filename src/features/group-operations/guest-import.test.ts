import { describe, it, expect } from 'vitest';
import { guestHeaders, parseGuestGrid } from './guest-import';
describe('Visa guest spreadsheet import', () => {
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
