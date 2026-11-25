import { describe, expect, it } from 'vitest';
import { countryCodeFrom, countryLabel } from '@/lib/countries';
import { guestIssues, profileIssues, toLatinUpper, toPassportNo } from './evisa-schema';
import { normalizeProfile } from './guest-profile';

const paths = (issues: { path: string }[]) => issues.map((i) => i.path);
const today = '2026-11-25';

describe('Chuẩn hoá chữ Latin và quốc tịch', () => {
  it('bỏ dấu tiếng Việt, đ → D, viết hoa và gộp khoảng trắng', () => {
    expect(toLatinUpper('  Triệu   Quang Nam ')).toBe('TRIEU QUANG NAM');
    expect(toLatinUpper('Đặng Thị Ánh')).toBe('DANG THI ANH');
    expect(toPassportNo(' e 1234 5678 ')).toBe('E12345678');
  });
  it('nhận mã ISO-2, mã MRZ 3 chữ, tên Việt hoặc Anh', () => {
    expect(['CN', 'chn', 'Trung Quốc', 'trung quoc', 'China'].map(countryCodeFrom)).toEqual([
      'CN',
      'CN',
      'CN',
      'CN',
      'CN',
    ]);
    expect(countryCodeFrom('Hà Nội')).toBeUndefined();
    // "HN" là mã hợp lệ (Honduras): picker hiện rõ tên nên người nhập thấy ngay nếu chọn nhầm.
    expect(countryLabel('HN')).toBe('Honduras (HN)');
    expect(countryLabel('CN')).toBe('Trung Quốc (CN)');
    expect(countryLabel('Hà Nội')).toBe('Hà Nội');
  });
});

describe('Luật hồ sơ e-visa', () => {
  it('hồ sơ trống không có lỗi — thiếu trường bắt buộc không chặn lưu', () => {
    expect(profileIssues(normalizeProfile(), today)).toEqual([]);
  });
  it('bắt tên không phải Latin in hoa, số hộ chiếu, điện thoại, email sai định dạng', () => {
    const issues = profileIssues(
      normalizeProfile({
        surname: 'Triệu',
        givenNames: '张伟',
        passportNumber: 'E12',
        contactPhone: 'gọi zalo',
        registrationEmail: 'abc',
        previousNationality: 'Hà Nội',
      }),
      today,
    );
    expect(paths(issues)).toEqual([
      'surname',
      'givenNames',
      'passportNumber',
      'contactPhone',
      'registrationEmail',
      'previousNationality',
    ]);
  });
  it('hộ chiếu phải còn hạn 6 tháng tính từ ngày nhập cảnh', () => {
    const base = { entryDate: '2026-12-25', exitDate: '2026-12-27' };
    expect(
      paths(profileIssues(normalizeProfile({ ...base, passportExpiresOn: '2027-06-24' }), today)),
    ).toEqual(['passportExpiresOn']);
    expect(profileIssues(normalizeProfile({ ...base, passportExpiresOn: '2027-06-25' }), today)).toEqual([]);
  });
  it('e-visa tối đa 90 ngày và ngày đi nằm trong hiệu lực', () => {
    expect(
      paths(
        profileIssues(normalizeProfile({ visaValidFrom: '2026-12-01', visaValidUntil: '2027-03-01' }), today),
      ),
    ).toEqual(['visaValidUntil']);
    expect(
      profileIssues(normalizeProfile({ visaValidFrom: '2026-12-01', visaValidUntil: '2027-03-01' }), today)[0]
        .message,
    ).toContain('90 ngày');
    expect(
      profileIssues(normalizeProfile({ visaValidFrom: '2026-12-01', visaValidUntil: '2027-02-28' }), today),
    ).toEqual([]);
  });
  it('ngày sinh không ở tương lai và không quá 120 tuổi', () => {
    expect(paths(profileIssues(normalizeProfile({ dateOfBirth: '2027-01-01' }), today))).toEqual([
      'dateOfBirth',
    ]);
    expect(paths(profileIssues(normalizeProfile({ dateOfBirth: '1890-01-01' }), today))).toEqual([
      'dateOfBirth',
    ]);
  });
  it('khách: họ tên bắt buộc và Latin, quốc tịch phải là mã trong danh sách', () => {
    const profile = normalizeProfile();
    expect(paths(guestIssues({ fullName: '', nationality: '', profile }))).toEqual(['fullName']);
    expect(paths(guestIssues({ fullName: 'Triệu Quang Nam', nationality: 'Hà Nội', profile }))).toEqual([
      'fullName',
      'nationality',
    ]);
    expect(guestIssues({ fullName: "ZHANG WEI O'NEIL-LI", nationality: 'CN', profile })).toEqual([]);
  });
});
