import type { FieldErrors, Resolver } from 'react-hook-form';
import { countryByCode } from '@/lib/countries';
import { evisaRequiredKeys, evisaSteps, stepOf, type EvisaStepId, type StepFieldKey } from './evisa-fields';
import { guestIssues, isFilled, toLatinUpper, toPassportNo } from './evisa-schema';
import { uniqueIssues } from './evisa-unique';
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

/**
 * Thông tin thường giống nhau cho cả đoàn: chuyến đi, nơi lưu trú, bên đón tiếp, email nhận kết quả
 * (thường là email đại lý), cơ quan cấp và loại hộ chiếu. Nhập một lần ở "Thông tin chung của đoàn".
 */
export const SHARED_KEYS = [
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
  'registrationEmail',
  'passportType',
  'passportIssuingAuthority',
] as const satisfies readonly (keyof EvisaProfile)[];
export type SharedKey = (typeof SHARED_KEYS)[number];
export type SharedValues = Record<SharedKey, string>;
const FALLBACK: Partial<SharedValues> = {
  visaEntryType: 'SINGLE',
  purposeOfEntry: 'Du lịch',
  passportType: 'Phổ thông',
};

/**
 * Giá trị chung của đoàn: giá trị mà ít nhất một nửa số khách đã nhập ô đó đang dùng (bỏ qua khách
 * `exclude`); không có thì ngày theo đoàn và mặc định (một lần, du lịch, phổ thông).
 */
export function sharedDefaults(group: Detail, exclude?: Guest): SharedValues {
  const guests = group.guests.filter((g) => g.id !== exclude?.id);
  const out = {} as SharedValues;
  for (const key of SHARED_KEYS) {
    const counts = new Map<string, number>();
    for (const g of guests) {
      const v = String(g.profile?.[key] ?? '').trim();
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const filled = [...counts.values()].reduce((a, b) => a + b, 0);
    const [top, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    out[key] = n * 2 >= filled && n > 0 ? top : (FALLBACK[key] ?? '');
  }
  out.visaValidFrom ||= group.startDate;
  out.visaValidUntil ||= group.endDate;
  out.entryDate ||= group.startDate;
  out.exitDate ||= group.endDate;
  return out;
}

export function defaultValues(group: Detail, guest?: Guest): GuestFormValues {
  const profile = normalizeProfile(guest?.profile);
  let nationality = guest?.nationality ?? '';
  if (!guest) {
    Object.assign(profile, sharedDefaults(group));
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
 * Resolver cho react-hook-form: chuẩn hoá rồi kiểm tra; lỗi định dạng / luật chéo / trùng khách khác trong
 * đoàn (`others`, đã bỏ khách đang sửa) gắn đúng ô. Thiếu trường bắt buộc không chặn lưu.
 * Giá trị đã chuẩn hoá là giá trị được gửi đi.
 */
export const guestResolverFor =
  (others: () => Guest[]): Resolver<GuestFormValues> =>
  async (raw) => {
    const values = normalizeValues(raw);
    const issues = [...guestIssues(values), ...uniqueIssues(values, others())];
    return toResult(values, issues);
  };
export const guestResolver = guestResolverFor(() => []);

function toResult(values: GuestFormValues, issues: { path: StepFieldKey; message: string }[]) {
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
}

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
