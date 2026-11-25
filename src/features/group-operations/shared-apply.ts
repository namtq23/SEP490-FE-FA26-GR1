import { countryByCode } from '@/lib/countries';
import { SHARED_KEYS, type SharedKey, type SharedValues } from './evisa-form';
import { isFilled, toLatinUpper, toPassportNo } from './evisa-schema';
import { normalizeProfile } from './guest-profile';
import type { Guest } from './types';

/** Khách còn sửa được hồ sơ (chưa vào xử lý) — giống `GuestList.editable`. */
export const sharedEditable = (g: Guest) => ['MISSING', 'READY'].includes(g.visaStatus);

export interface SharedPatch {
  guest: Guest;
  changed: SharedKey[];
  /** Body PATCH /group-operations/:id/guests/:guestId (kèm `previous` để BE phát hiện sửa đồng thời). */
  input: object;
}

/**
 * Áp thông tin chung cho các khách: mặc định chỉ điền ô đang trống; `overwrite` thì thay cả giá trị khác.
 * Khách có thay đổi bị bỏ "Đã đối chiếu" (phải đối chiếu lại); khách không đổi gì thì bỏ qua.
 */
export function sharedPatches(
  guests: Guest[],
  values: Partial<SharedValues>,
  overwrite: boolean,
): SharedPatch[] {
  const out: SharedPatch[] = [];
  for (const guest of guests.filter(sharedEditable)) {
    const before = normalizeProfile(guest.profile);
    const after = { ...before };
    const changed: SharedKey[] = [];
    for (const key of SHARED_KEYS) {
      const value = (values[key] ?? '').trim();
      if (!value || before[key] === value) continue;
      if (!overwrite && isFilled(before[key])) continue;
      after[key] = value;
      changed.push(key);
    }
    if (!changed.length) continue;
    after.verification = '';
    // Dữ liệu cũ chưa chuẩn (tên thường, số hộ chiếu có khoảng trắng) chuẩn hoá luôn để BE nhận.
    after.surname = toLatinUpper(after.surname);
    after.givenNames = toLatinUpper(after.givenNames);
    after.passportNumber = toPassportNo(after.passportNumber);
    out.push({
      guest,
      changed,
      input: {
        fullName: toLatinUpper(guest.fullName),
        nationality: countryByCode(guest.nationality)?.code ?? guest.nationality,
        needsVisa: guest.needsVisa,
        documentNote: guest.documentNote,
        profile: after,
        previous: {
          fullName: guest.fullName,
          nationality: guest.nationality,
          needsVisa: guest.needsVisa,
          documentNote: guest.documentNote,
          profile: before,
        },
      },
    });
  }
  return out;
}
