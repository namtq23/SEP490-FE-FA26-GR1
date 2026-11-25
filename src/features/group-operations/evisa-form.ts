import type { FieldErrors, Resolver } from 'react-hook-form';
import { countryByCode } from '@/lib/countries';
import { evisaRequiredKeys, evisaSteps, stepOf, type EvisaStepId, type StepFieldKey } from './evisa-fields';
import { guestIssues, isFilled, toLatinUpper, toPassportNo } from './evisa-schema';
import { normalizeProfile, type EvisaProfile } from './guest-profile';
import type { Detail, Guest } from './types';

export interface GuestFormValues {
  fullName: string;
  nationality: string;
  needsVisa: boolean;
  documentNote: string;
  profile: EvisaProfile;
}
export type FormPath = 'fullName' | 'nationality' | `profile.${keyof EvisaProfile}`;
export const pathOf = (key: StepFieldKey): FormPath =>
  key === 'fullName' || key === 'nationality' ? key : `profile.${key}`;
export const valueOf = (v: GuestFormValues, key: StepFieldKey) =>
  key === 'fullName' || key === 'nationality' ? v[key] : v.profile[key];

/** Thông tin chuyến đi thường giống nhau trong đoàn → điền sẵn theo khách nhập trước. */
export const SHARED_TRIP_KEYS = [
  'visaEntryType',
  'purposeOfEntry',
  'visaValidFrom',
  'visaValidUntil',
  'entryDate',
  'exitDate',
  'entryCheckpoint',
  'exitCheckpoint',
  'temporaryProvince',
  'temporaryAddress',
  'hostName',
  'hostPhone',
  'hostAddress',
] as const satisfies readonly (keyof EvisaProfile)[];

/** Khách gần nhất (id lớn nhất, khác khách đang sửa) đã có thông tin chuyến đi. */
export function previousGuest(group: Detail, current?: Guest) {
  return [...group.guests]
    .filter((g) => g.id !== current?.id && SHARED_TRIP_KEYS.some((k) => isFilled(g.profile?.[k])))
    .sort((a, b) => b.id - a.id)[0];
}

export function defaultValues(group: Detail, guest?: Guest): GuestFormValues {
  const profile = normalizeProfile(guest?.profile);
  let nationality = guest?.nationality ?? '';
  if (!guest) {
    const prev = previousGuest(group);
    for (const key of SHARED_TRIP_KEYS) profile[key] = String(prev?.profile?.[key] ?? '');
    const last = [...group.guests].sort((a, b) => b.id - a.id)[0];
    nationality = countryByCode(last?.nationality) ? last!.nationality : 'CN';
  }
  profile.entryDate ||= group.startDate;
  profile.exitDate ||= group.endDate;
  profile.visaValidFrom ||= group.startDate;
  profile.visaValidUntil ||= group.endDate;
  return {
    fullName: guest?.fullName ?? '',
    nationality,
    needsVisa: guest?.needsVisa ?? true,
    documentNote: guest?.documentNote ?? '',
    profile,
  };
}

/** Tên Latin in hoa, số hộ chiếu bỏ khoảng trắng — dữ liệu cũ "Trieu Quang Nam" không bị báo lỗi oan. */
export function normalizeValues(v: GuestFormValues): GuestFormValues {
  return {
    ...v,
    fullName: toLatinUpper(v.fullName),
    profile: {
      ...v.profile,
      surname: toLatinUpper(v.profile.surname),
      givenNames: toLatinUpper(v.profile.givenNames),
      passportNumber: toPassportNo(v.profile.passportNumber),
    },
  };
}

/**
 * Resolver cho react-hook-form: chuẩn hoá rồi kiểm tra; lỗi định dạng / luật chéo gắn đúng ô.
 * Thiếu trường bắt buộc không chặn lưu. Giá trị đã chuẩn hoá là giá trị được gửi đi.
 */
export const guestResolver: Resolver<GuestFormValues> = async (raw) => {
  const values = normalizeValues(raw);
  const issues = guestIssues(values);
  if (!issues.length) return { values, errors: {} };
  const errors: Record<string, unknown> = {};
  for (const { path, message } of issues) {
    const error = { type: 'validate', message };
    if (path === 'fullName' || path === 'nationality') errors[path] ??= error;
    else {
      const profile = (errors.profile ??= {}) as Record<string, unknown>;
      profile[path] ??= error;
    }
  }
  return { values: {}, errors: errors as FieldErrors<GuestFormValues> };
};

/** Lỗi theo thứ tự các bước → dùng cho khung tóm tắt lỗi và nhảy tới ô lỗi đầu tiên. */
export function errorList(errors: FieldErrors<GuestFormValues>) {
  const out: { key: StepFieldKey; message: string }[] = [];
  const push = (key: StepFieldKey, e: unknown) => {
    const message = (e as { message?: unknown } | undefined)?.message;
    if (typeof message === 'string') out.push({ key, message });
  };
  push('fullName', errors.fullName);
  push('nationality', errors.nationality);
  for (const [key, e] of Object.entries(errors.profile ?? {})) push(key as StepFieldKey, e);
  const order = evisaSteps.map((s) => s.id);
  return out.sort((a, b) => order.indexOf(stepOf(a.key)) - order.indexOf(stepOf(b.key)));
}

export type StepState = 'done' | 'missing' | 'error' | 'empty';
export interface StepStatus {
  state: StepState;
  missing: number;
  errors: number;
}
export function stepStatus(
  id: EvisaStepId,
  values: GuestFormValues,
  errors: { key: StepFieldKey }[],
): StepStatus {
  const step = evisaSteps.find((s) => s.id === id)!;
  const required = step.fields.filter((k) => evisaRequiredKeys.includes(k));
  const missing = values.needsVisa ? required.filter((k) => !isFilled(valueOf(values, k))).length : 0;
  const errorCount = errors.filter((e) => stepOf(e.key) === id).length;
  const touched = [...step.fields, ...(step.extra ?? [])].some((k) => isFilled(valueOf(values, k)));
  return {
    missing,
    errors: errorCount,
    state: errorCount ? 'error' : missing ? 'missing' : touched || required.length ? 'done' : 'empty',
  };
}
export function requiredProgress(values: GuestFormValues) {
  const done = evisaRequiredKeys.filter((k) => isFilled(valueOf(values, k))).length;
  return { done, total: evisaRequiredKeys.length };
}
