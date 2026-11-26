import { countryByCode } from '@/lib/countries';
import type { EvisaProfile } from './guest-profile';
import type { StepFieldKey } from './evisa-fields';

/*
 * Luật kiểm tra hồ sơ e-visa — dùng cho form (lỗi gắn từng ô), nhập Excel và giống luật BE
 * (`evisa-profile.schemas.ts`, `group-operations.schemas.ts`). Thiếu trường bắt buộc KHÔNG phải lỗi ở đây:
 * hồ sơ được lưu dở rồi bổ sung, phần thiếu hiện ở tiến độ.
 */

/** "Triệu Quang Nam" → "TRIEU QUANG NAM": bỏ dấu, đ→D, viết hoa, gộp khoảng trắng. */
export function toLatinUpper(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}
/** Số hộ chiếu: bỏ khoảng trắng, viết hoa. */
export const toPassportNo = (text: string) => text.replace(/\s+/g, '').toUpperCase();

export const LATIN_NAME = /^[A-Z][A-Z' -]*$/;
export const PASSPORT_NO = /^[A-Z0-9]{6,12}$/;
export const PHONE = /^\+?[0-9][0-9 ().-]{5,19}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MONEY = /^\d{1,12}(?:\.\d{1,2})?$/;

export const PHONE_KEYS = [
  'contactPhone',
  'emergencyPhone',
  'employerPhone',
  'vietnamPhone',
  'hostPhone',
] as const;

export interface FieldIssue {
  path: StepFieldKey;
  message: string;
}

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
function addMonths(iso: string, months: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function profileIssues(p: EvisaProfile, today = new Date().toISOString().slice(0, 10)): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const add = (invalid: unknown, path: StepFieldKey, message: string) => {
    if (invalid) issues.push({ path, message });
  };
  for (const key of ['surname', 'givenNames'] as const)
    add(p[key] && !LATIN_NAME.test(p[key]), key, 'Chỉ chữ Latin in hoa không dấu (A–Z), dấu cách, gạch nối');
  add(
    p.passportNumber && !PASSPORT_NO.test(p.passportNumber),
    'passportNumber',
    'Số hộ chiếu gồm 6–12 chữ in hoa hoặc số, không dấu cách',
  );
  for (const key of PHONE_KEYS)
    add(
      p[key] && !PHONE.test(p[key]),
      key,
      'Số điện thoại chỉ gồm số, dấu +, khoảng trắng, ngoặc, gạch (7–20 ký tự)',
    );
  add(p.registrationEmail && !EMAIL.test(p.registrationEmail), 'registrationEmail', 'Email không hợp lệ');
  add(
    p.previousNationality && !countryByCode(p.previousNationality),
    'previousNationality',
    'Chọn quốc tịch trong danh sách',
  );
  add(
    p.intendedExpenseUsd && !MONEY.test(p.intendedExpenseUsd),
    'intendedExpenseUsd',
    'Chi phí phải là số không âm, tối đa 2 số lẻ',
  );

  add(p.dateOfBirth && p.dateOfBirth > today, 'dateOfBirth', 'Ngày sinh không được ở tương lai');
  add(
    p.dateOfBirth && p.dateOfBirth <= today && day(today) - day(p.dateOfBirth) > 120 * 366,
    'dateOfBirth',
    'Ngày sinh không hợp lệ (quá 120 tuổi)',
  );
  add(
    p.dateOfBirth && p.passportIssuedOn && p.passportIssuedOn < p.dateOfBirth,
    'passportIssuedOn',
    'Ngày cấp hộ chiếu không được trước ngày sinh',
  );
  add(
    p.passportIssuedOn && p.passportExpiresOn && p.passportExpiresOn <= p.passportIssuedOn,
    'passportExpiresOn',
    'Ngày hết hạn hộ chiếu phải sau ngày cấp',
  );
  add(
    p.visaValidFrom && p.visaValidUntil && p.visaValidUntil < p.visaValidFrom,
    'visaValidUntil',
    'Hiệu lực visa đến phải từ ngày bắt đầu trở đi',
  );
  add(
    p.visaValidFrom && p.visaValidUntil && day(p.visaValidUntil) - day(p.visaValidFrom) + 1 > 90,
    'visaValidUntil',
    'E-visa có hiệu lực tối đa 90 ngày',
  );
  add(
    p.entryDate && p.exitDate && p.exitDate < p.entryDate,
    'exitDate',
    'Ngày xuất cảnh không được trước ngày nhập cảnh',
  );
  add(
    p.entryDate && p.visaValidFrom && p.entryDate < p.visaValidFrom,
    'entryDate',
    'Ngày nhập cảnh phải nằm trong hiệu lực visa đề nghị',
  );
  add(
    p.exitDate && p.visaValidUntil && p.exitDate > p.visaValidUntil,
    'exitDate',
    'Ngày xuất cảnh phải nằm trong hiệu lực visa đề nghị',
  );
  if (p.exitDate && p.passportExpiresOn && p.exitDate > p.passportExpiresOn)
    add(true, 'passportExpiresOn', 'Hộ chiếu hết hạn trước ngày xuất cảnh dự kiến');
  else
    add(
      p.entryDate && p.passportExpiresOn && p.passportExpiresOn < addMonths(p.entryDate, 6),
      'passportExpiresOn',
      'Hộ chiếu phải còn hạn ít nhất 6 tháng tính từ ngày nhập cảnh',
    );
  add(
    p.portraitDocumentId && p.portraitDocumentId === p.passportDocumentId,
    'portraitDocumentId',
    'Chọn hai tệp riêng cho chân dung và hộ chiếu',
  );
  return issues;
}

/** Lỗi của cả khách: họ tên (bắt buộc, Latin), quốc tịch (mã ISO) và hồ sơ. */
export function guestIssues(g: {
  fullName: string;
  nationality: string;
  profile: EvisaProfile;
}): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (!g.fullName.trim()) issues.push({ path: 'fullName', message: 'Nhập họ tên trên hộ chiếu' });
  else if (!LATIN_NAME.test(g.fullName))
    issues.push({ path: 'fullName', message: 'Họ tên chỉ gồm chữ Latin in hoa không dấu (A–Z)' });
  if (g.nationality && !countryByCode(g.nationality))
    issues.push({ path: 'nationality', message: 'Chọn quốc tịch trong danh sách' });
  return [...issues, ...profileIssues(g.profile)];
}

/** Ô bắt buộc còn trống (họ tên, quốc tịch, hồ sơ) — để tính tiến độ, không chặn lưu. */
export function isFilled(value: unknown) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}
