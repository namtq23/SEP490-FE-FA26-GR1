import { describe, expect, it } from 'vitest';
import { guestResolverFor, errorList } from './evisa-form';
import { identityKey, importDuplicates, uniqueIssues } from './evisa-unique';
import { normalizeProfile } from './guest-profile';
import type { Guest } from './types';

const guest = (id: number, fullName: string, profile: Guest['profile'] = {}, nationality = 'CN'): Guest => ({
  id,
  fullName,
  nationality,
  needsVisa: true,
  documentNote: '',
  visaStatus: 'MISSING',
  profile,
});
const others = [
  guest(1, 'ZHANG WEI', { passportNumber: 'E12345678', passportDocumentId: 10, portraitDocumentId: 11 }),
  guest(2, 'LI NA', { dateOfBirth: '1990-01-01' }),
];
const paths = (issues: { path: string }[]) => issues.map((i) => i.path);

describe('Trường duy nhất trong đoàn', () => {
  it('số hộ chiếu không phân biệt hoa thường / khoảng trắng', () => {
    expect(identityKey(guest(0, 'A', { passportNumber: 'e 1234 5678' }))).toBe('p:E12345678');
    expect(paths(uniqueIssues(guest(0, 'WANG FANG', { passportNumber: 'e12345678' }), others))).toEqual([
      'passportNumber',
    ]);
  });
  it('chưa có hộ chiếu: trùng họ tên (không dấu) + quốc tịch + ngày sinh', () => {
    expect(paths(uniqueIssues(guest(0, 'Lí Na', { dateOfBirth: '1990-01-01' }), others))).toEqual([
      'fullName',
    ]);
    expect(uniqueIssues(guest(0, 'LI NA', { dateOfBirth: '1991-01-01' }), others)).toEqual([]);
    expect(uniqueIssues(guest(0, 'LI NA', { dateOfBirth: '1990-01-01' }, 'TW'), others)).toEqual([]);
    // Có số hộ chiếu riêng thì không coi là trùng dù cùng tên.
    expect(
      uniqueIssues(guest(0, 'LI NA', { dateOfBirth: '1990-01-01', passportNumber: 'E99999999' }), others),
    ).toEqual([]);
  });
  it('một ảnh chỉ gắn cho một khách', () => {
    expect(
      paths(uniqueIssues(guest(0, 'WANG FANG', { passportDocumentId: 11, portraitDocumentId: 12 }), others)),
    ).toEqual(['passportDocumentId']);
  });
  it('form mới chưa nhập gì thì không báo trùng', () => {
    expect(uniqueIssues(guest(0, ''), [guest(3, '')])).toEqual([]);
  });
  it('form báo trùng ngay tại ô (resolver), bỏ qua chính khách đang sửa', async () => {
    const resolver = guestResolverFor(() => others.filter((g) => g.id !== 1));
    const values = {
      fullName: 'ZHANG WEI',
      nationality: 'CN',
      needsVisa: true,
      documentNote: '',
      profile: normalizeProfile({ passportNumber: 'E12345678' }),
    };
    const opts = { fields: {}, shouldUseNativeValidation: false };
    expect((await resolver(values, undefined, opts)).errors).toEqual({});
    const all = guestResolverFor(() => others);
    expect(errorList((await all(values, undefined, opts)).errors).map((e) => e.key)).toEqual([
      'passportNumber',
    ]);
  });
  it('nhập Excel: báo dòng trùng trong file và trùng khách đã có', () => {
    const rows = [
      { ...guest(0, 'WANG FANG', { passportNumber: 'G1' + '0000000' }), sourceRow: 2 },
      { ...guest(0, 'WANG FANG', { passportNumber: 'G10000000' }), sourceRow: 3 },
      { ...guest(0, 'ZHANG WEI', { passportNumber: 'E12345678' }), sourceRow: 4 },
      { ...guest(0, 'CHEN JIE'), sourceRow: 5 },
    ];
    expect(importDuplicates(rows, others)).toEqual([
      'Dòng 3 (WANG FANG): trùng số hộ chiếu với dòng 2',
      'Dòng 4 (ZHANG WEI): trùng số hộ chiếu với khách đã có ZHANG WEI',
    ]);
  });
});
