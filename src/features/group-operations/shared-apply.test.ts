import { describe, expect, it } from 'vitest';
import { sharedPatches } from './shared-apply';
import type { Guest } from './types';

const guest = (id: number, patch: Partial<Guest> = {}): Guest => ({
  id,
  fullName: `KHACH ${'ABC'[id]}`,
  nationality: 'CN',
  needsVisa: true,
  documentNote: '',
  visaStatus: 'MISSING',
  ...patch,
});

describe('Áp thông tin chung cho cả đoàn', () => {
  const guests = [
    guest(0, { profile: { temporaryProvince: '', registrationEmail: '' } }),
    guest(1, { profile: { temporaryProvince: 'Huế', verification: 'CHECKED' }, visaStatus: 'READY' }),
    guest(2, { visaStatus: 'PROCESSING' }),
  ];
  it('mặc định chỉ điền ô trống, bỏ khách đang xử lý, bỏ đối chiếu ở khách có thay đổi', () => {
    const patches = sharedPatches(
      guests,
      { temporaryProvince: 'Hà Nội', registrationEmail: 'visa@dl.cn' },
      false,
    );
    expect(patches.map((p) => [p.guest.id, p.changed])).toEqual([
      [0, ['temporaryProvince', 'registrationEmail']],
      [1, ['registrationEmail']],
    ]);
    const input = patches[1].input as {
      profile: Record<string, string>;
      previous: { profile: Record<string, string> };
    };
    expect(input.profile).toMatchObject({
      temporaryProvince: 'Huế',
      registrationEmail: 'visa@dl.cn',
      verification: '',
    });
    expect(input.previous.profile.verification).toBe('CHECKED');
  });
  it('ghi đè thì thay cả giá trị khác; khách đã đúng giá trị thì bỏ qua', () => {
    const patches = sharedPatches(guests, { temporaryProvince: 'Huế' }, true);
    expect(patches.map((p) => p.guest.id)).toEqual([0]);
    expect(sharedPatches(guests, { temporaryProvince: 'Hà Nội' }, true).map((p) => p.guest.id)).toEqual([
      0, 1,
    ]);
  });
  it('chuẩn hoá dữ liệu cũ để BE nhận: tên Latin in hoa, mã quốc tịch', () => {
    const [p] = sharedPatches(
      [
        guest(0, {
          fullName: 'Triệu Quang Nam',
          nationality: 'cn',
          profile: { passportNumber: 'e 123 4567' },
        }),
      ],
      { temporaryProvince: 'Huế' },
      false,
    );
    expect(p.input).toMatchObject({
      fullName: 'TRIEU QUANG NAM',
      nationality: 'CN',
      profile: { passportNumber: 'E1234567' },
      previous: { fullName: 'Triệu Quang Nam', nationality: 'cn' },
    });
  });
});
