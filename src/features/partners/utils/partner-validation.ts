export const PARTNER_COUNTRIES = [
  { code: 'TW', label: 'Đài Loan (TW)', phoneHint: '+886 9xx xxx xxx' },
  { code: 'CN', label: 'Trung Quốc (CN)', phoneHint: '+86 13x xxxx xxxx' },
  { code: 'SG', label: 'Singapore (SG)', phoneHint: '+65 9xxx xxxx' },
  { code: 'HK', label: 'Hồng Kông (HK)', phoneHint: '+852 9xxx xxxx' },
] as const;

export type PartnerCountryCode = (typeof PARTNER_COUNTRIES)[number]['code'];

/**
 * Tên quốc gia để hiển thị. Form lưu mã ("HK"), dữ liệu cũ/seed lưu tên ("Hồng Kông") → quy mã về tên để
 * danh sách không hiện cùng một nước hai kiểu.
 */
export function partnerCountryName(country: string | null | undefined): string | null {
  const v = country?.trim();
  if (!v) return null;
  const hit = PARTNER_COUNTRIES.find((c) => c.code === v.toUpperCase());
  return hit ? hit.label.replace(/\s*\([A-Z]{2}\)$/, '') : v;
}

const CODE_REGEX = /^[A-Za-z0-9_-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Gợi ý mã đối tác viết hoa từ tên (vd "Happy Travel" -> "HT" hoặc "HAPPY-TRAVEL"). */
export function suggestPartnerCode(name: string, country?: string | null): string {
  const words = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return '';
  const base =
    words.length === 1
      ? words[0].slice(0, 8)
      : words
          .slice(0, 4)
          .map((w) => w[0])
          .join('');
  return country ? `${country}-${base}` : base;
}

export function validatePartnerCode(code: string): string | undefined {
  const trimmed = code.trim();
  if (!trimmed) return 'Nhập mã đối tác.';
  if (!CODE_REGEX.test(trimmed)) return 'Mã chỉ gồm chữ, số, gạch ngang (-) hoặc gạch dưới (_).';
  return undefined;
}

export function validatePartnerEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return undefined;
  if (!EMAIL_REGEX.test(trimmed)) return 'Email không đúng định dạng.';
  return undefined;
}

export function validatePartnerPhone(phone: string, country?: string | null): string | undefined {
  const trimmed = phone.trim();
  if (!trimmed) return undefined;
  if (!/^[+\d\s\-()]+$/.test(trimmed)) return 'Số điện thoại chỉ gồm số và +, -, (), khoảng trắng.';
  const compact = trimmed.replace(/[\s\-()]/g, '');
  const digits = compact.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return 'Số điện thoại phải gồm 8–15 chữ số.';

  switch (country) {
    case 'TW':
      return /^(\+?8860?|0)[2-9]\d{7,8}$/.test(compact) ? undefined : 'SĐT Đài Loan chưa đúng định dạng.';
    case 'CN':
      return /^(\+?86)?(1[3-9]\d{9}|0\d{9,11})$/.test(compact)
        ? undefined
        : 'SĐT Trung Quốc chưa đúng định dạng.';
    case 'SG':
      return /^(\+?65)?[689]\d{7}$/.test(compact) ? undefined : 'SĐT Singapore chưa đúng định dạng.';
    case 'HK':
      return /^(\+?852)?[235689]\d{7}$/.test(compact) ? undefined : 'SĐT Hồng Kông chưa đúng định dạng.';
    default:
      return undefined;
  }
}
