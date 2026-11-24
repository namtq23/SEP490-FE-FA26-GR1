import { describe, expect, it } from 'vitest';
import { GUEST_HEADERS, guestTemplateGrid, parseGuestGrid } from './guest-import';

const countries = [
  { id: 1, name: 'Việt Nam', code: 'VN' },
  { id: 36, name: 'Trung Quốc', code: 'CN' },
];
const visaTypes = [
  { id: 35, name: 'Thị thực điện tử (eVisa)', code: 'EVISA' },
  { id: 34, name: 'Công văn nhập cảnh', code: 'APPROVAL_LETTER' },
];
const header = [...GUEST_HEADERS];

describe('parseGuestGrid (UC-D02)', () => {
  it('maps nationality and visa type by name or code, dates, and special requests', () => {
    const r = parseGuestGrid(
      [
        header,
        ['li wei', 'cn', '02/03/1990', 'm', 'e1234567', 43831, '2031-01-01', 'EVISA', 'Ăn chay, phòng đơn', 'Dị ứng tôm'],
        ['WANG FANG', 'Trung Quoc', '', '', '', '', '', '', '', ''],
      ],
      countries,
      visaTypes,
    );
    expect(r.errors).toEqual([]);
    expect(r.guests[0]).toEqual({
      fullName: 'li wei',
      gender: 'M',
      dateOfBirth: '1990-03-02',
      nationalityCountryId: 36,
      passportNumber: 'E1234567',
      passportIssuedOn: '2020-01-01',
      passportExpiresOn: '2031-01-01',
      visaTypeId: 35,
      specialRequests: ['VEGETARIAN', 'SINGLE_ROOM'],
      specialNote: 'Dị ứng tôm',
    });
    expect(r.guests[1]).toMatchObject({ nationalityCountryId: 36, visaTypeId: null, passportNumber: null });
  });

  it('reports every problem with its line number', () => {
    const r = parseGuestGrid(
      [header, ['', 'Mars', '31/02/1990', 'Z', '', '', '', 'Visa mặt trăng', 'Bay', '']],
      countries,
      visaTypes,
    );
    expect(r.errors).toEqual([
      'Dòng 2: thiếu họ tên.',
      'Dòng 2: giới tính dùng M, F hoặc X.',
      'Dòng 2: không có quốc tịch "Mars" trong danh mục.',
      'Dòng 2: không có loại visa "Visa mặt trăng" (chỉ chọn loại đang có dịch vụ của NCC visa).',
      'Dòng 2: không hiểu yêu cầu đặc biệt "Bay".',
      'Dòng 2: ngày "31/02/1990" không hợp lệ (dùng YYYY-MM-DD hoặc DD/MM/YYYY).',
    ]);
  });

  it('rejects a file without the template header', () => {
    expect(parseGuestGrid([['Name', 'Country']], countries, visaTypes).errors[0]).toMatch(/không đúng mẫu/);
  });

  it('round-trips its own template', () => {
    const r = parseGuestGrid(guestTemplateGrid('Công văn nhập cảnh'), countries, visaTypes);
    expect(r.errors).toEqual([]);
    expect(r.guests[0]).toMatchObject({ nationalityCountryId: 1, visaTypeId: 34, specialRequests: ['VEGETARIAN'] });
  });
});
