import { describe, expect, it } from 'vitest';
import { evisaRequiredCount, evisaSteps, stepOf } from './evisa-fields';
import { defaultValues, errorList, guestResolver, sharedDefaults, stepStatus } from './evisa-form';
import { emptyProfile, normalizeProfile } from './guest-profile';
import type { Detail, Guest } from './types';

const guest = (id: number, patch: Partial<Guest> = {}): Guest => ({
  id,
  fullName: `KHACH ${id}`,
  nationality: 'CN',
  needsVisa: true,
  documentNote: '',
  visaStatus: 'MISSING',
  ...patch,
});
const group = (guests: Guest[]) =>
  ({ id: 1, name: 'Đoàn', startDate: '2026-12-25', endDate: '2026-12-27', guests }) as unknown as Detail;

describe('Bước nhập hồ sơ e-visa', () => {
  it('mỗi trường hồ sơ thuộc đúng một bước (Excel và form không lệch nhau)', () => {
    const placed = evisaSteps.flatMap((s) => [...s.fields, ...(s.extra ?? [])]);
    expect(new Set(placed).size).toBe(placed.length);
    for (const key of Object.keys(emptyProfile)) expect(placed).toContain(key);
    expect(placed).toContain('fullName');
    expect(placed).toContain('nationality');
    expect(evisaRequiredCount).toBe(26);
  });
  it('khách mới: điền sẵn thông tin chung của đoàn, quốc tịch theo khách cuối hoặc CN', () => {
    const shared = {
      entryCheckpoint: 'Cửa khẩu quốc tế Hữu Nghị (Lạng Sơn)',
      registrationEmail: 'visa@dl.cn',
    };
    const v = defaultValues(
      group([guest(2, { profile: shared }), guest(5, { nationality: 'TW', profile: shared })]),
    );
    expect(v.nationality).toBe('TW');
    expect(v.profile).toMatchObject({
      ...shared,
      entryDate: '2026-12-25',
      visaValidUntil: '2026-12-27',
      visaEntryType: 'SINGLE',
      purposeOfEntry: 'Du lịch',
      passportType: 'Phổ thông',
      surname: '',
    });
    expect(defaultValues(group([])).nationality).toBe('CN');
  });
  it('giá trị chung = giá trị ít nhất một nửa số khách đã nhập đang dùng', () => {
    const g = group([
      guest(1, { profile: { temporaryProvince: 'Huế', registrationEmail: 'a@x.cn' } }),
      guest(2, { profile: { temporaryProvince: 'Huế', registrationEmail: 'b@x.cn' } }),
      guest(3, { profile: { temporaryProvince: 'Đà Nẵng', registrationEmail: 'c@x.cn' } }),
    ]);
    const s = sharedDefaults(g);
    expect(s.temporaryProvince).toBe('Huế');
    // Mỗi khách một email riêng → không có giá trị chung, không đoán bừa.
    expect(s.registrationEmail).toBe('');
    // Bỏ qua chính khách đang sửa khi tính.
    expect(sharedDefaults(g, g.guests[0]).temporaryProvince).toBe('Huế');
  });
  it('sửa khách: không lấy dữ liệu khách khác, chỉ điền ngày đoàn vào ô trống', () => {
    const me = guest(9, { nationality: 'HN', profile: { entryDate: '2026-12-26' } });
    const v = defaultValues(group([guest(1, { profile: { temporaryProvince: 'Huế' } }), me]), me);
    expect(v.nationality).toBe('HN');
    expect(v.profile).toMatchObject({
      entryDate: '2026-12-26',
      exitDate: '2026-12-27',
      temporaryProvince: '',
    });
  });
  it('resolver gắn lỗi đúng ô và sắp theo thứ tự bước', async () => {
    const values = {
      fullName: '张伟',
      nationality: 'CN',
      needsVisa: true,
      documentNote: '',
      profile: normalizeProfile({ contactPhone: 'abc', passportNumber: 'E1' }),
    };
    const { errors } = await guestResolver(values, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    const list = errorList(errors);
    expect(list.map((e) => e.key)).toEqual(['fullName', 'passportNumber', 'contactPhone']);
    expect(stepOf('contactPhone')).toBe('contact');
    expect(stepStatus('passport', values, list)).toMatchObject({ state: 'error', errors: 2 });
  });
  it('dữ liệu cũ chữ thường / có dấu được chuẩn hoá thay vì báo lỗi; chữ Hán vẫn báo lỗi', async () => {
    const base = { nationality: 'CN', needsVisa: true, documentNote: '' };
    const ok = await guestResolver(
      { ...base, fullName: 'Triệu Quang Nam', profile: normalizeProfile({ passportNumber: 'e 1234 5678' }) },
      undefined,
      { fields: {}, shouldUseNativeValidation: false },
    );
    expect(ok.errors).toEqual({});
    expect(ok.values).toMatchObject({
      fullName: 'TRIEU QUANG NAM',
      profile: { passportNumber: 'E12345678' },
    });
    const bad = await guestResolver({ ...base, fullName: '张伟', profile: normalizeProfile() }, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(errorList(bad.errors).map((e) => e.key)).toEqual(['fullName']);
  });
  it('khách không làm visa thì không tính thiếu hồ sơ', () => {
    const v = { ...defaultValues(group([])), needsVisa: false };
    expect(stepStatus('passport', v, [])).toMatchObject({ missing: 0 });
    expect(stepStatus('passport', { ...v, needsVisa: true }, []).missing).toBeGreaterThan(0);
  });
});
