import type { GuestInput, SpecialRequest } from '../services/quotation-guests.api';
import { SPECIAL_REQUEST_LABEL } from '../services/quotation-guests.api';

/**
 * Nhập danh sách đoàn từ Excel (UC-D02). Dựa trên bộ đọc của nhánh đoàn khách cũ (Kiên), đổi theo quyết định
 * mới: cột "Loại visa" (khách chọn, theo danh mục) thay cột "Cần visa"; thêm "Yêu cầu đặc biệt";
 * quốc tịch và loại visa so khớp theo tên hoặc mã của danh mục hệ thống.
 */
export const GUEST_HEADERS = [
  'Họ tên (như hộ chiếu)',
  'Quốc tịch',
  'Ngày sinh',
  'Giới tính (M/F/X)',
  'Số hộ chiếu',
  'Ngày cấp',
  'Ngày hết hạn',
  'Loại visa',
  'Yêu cầu đặc biệt',
  'Ghi chú',
] as const;

export interface NamedOption {
  id: number;
  name: string;
  code?: string;
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .trim()
    .toLowerCase();

function findOption(options: NamedOption[], value: string): NamedOption | undefined {
  const v = norm(value);
  return options.find((o) => norm(o.name) === v || (o.code && norm(o.code) === v));
}

const SPECIAL_BY_TEXT = new Map<string, SpecialRequest>(
  (Object.entries(SPECIAL_REQUEST_LABEL) as [SpecialRequest, string][]).flatMap(([code, label]) => [
    [norm(code), code],
    [norm(label), code],
  ]),
);

/** Ngày: ô ngày của Excel (số serial), YYYY-MM-DD hoặc DD/MM/YYYY. */
function parseDate(value: string | number | undefined, line: number, errors: string[]): string | null {
  if (value === undefined || value === '') return null;
  let text = String(value).trim();
  if (typeof value === 'number' || /^\d{4,5}(\.\d+)?$/.test(text))
    text = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(value)) * 86_400_000).toISOString().slice(0, 10);
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) {
    const [d, m, y] = text.split('/');
    text = `${y}-${m!.padStart(2, '0')}-${d!.padStart(2, '0')}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || new Date(`${text}T00:00:00Z`).toISOString().slice(0, 10) !== text) {
    errors.push(`Dòng ${line}: ngày "${String(value)}" không hợp lệ (dùng YYYY-MM-DD hoặc DD/MM/YYYY).`);
    return null;
  }
  return text;
}

export interface ParsedGuests {
  guests: GuestInput[];
  errors: string[];
}

export function parseGuestGrid(
  grid: (string | number)[][],
  countries: NamedOption[],
  visaTypes: NamedOption[],
): ParsedGuests {
  const header = (grid[0] ?? []).map((c) => norm(String(c)));
  if (GUEST_HEADERS.some((h, i) => header[i] !== norm(h)))
    return { guests: [], errors: ['File không đúng mẫu: tải "File mẫu" và giữ nguyên 10 cột tiêu đề.'] };
  const rows = grid.slice(1).filter((r) => r.some((c) => String(c ?? '').trim()));
  if (rows.length === 0 || rows.length > 500) return { guests: [], errors: ['Nhập từ 1 đến 500 khách mỗi lần.'] };

  const errors: string[] = [];
  const guests = rows.map((r, i): GuestInput => {
    const line = i + 2;
    const get = (n: number) => String(r[n] ?? '').trim();

    if (!get(0)) errors.push(`Dòng ${line}: thiếu họ tên.`);
    const gender = get(3).toUpperCase();
    if (gender && !['M', 'F', 'X'].includes(gender)) errors.push(`Dòng ${line}: giới tính dùng M, F hoặc X.`);

    const country = get(1) ? findOption(countries, get(1)) : undefined;
    if (get(1) && !country) errors.push(`Dòng ${line}: không có quốc tịch "${get(1)}" trong danh mục.`);
    const visaType = get(7) ? findOption(visaTypes, get(7)) : undefined;
    if (get(7) && !visaType)
      errors.push(`Dòng ${line}: không có loại visa "${get(7)}" (chỉ chọn loại đang có dịch vụ của NCC visa).`);

    const specialRequests = get(8)
      .split(/[,;]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .flatMap((t) => {
        const code = SPECIAL_BY_TEXT.get(norm(t));
        if (!code) errors.push(`Dòng ${line}: không hiểu yêu cầu đặc biệt "${t}".`);
        return code ? [code] : [];
      });

    return {
      fullName: get(0),
      gender: (gender || null) as GuestInput['gender'],
      dateOfBirth: parseDate(r[2], line, errors),
      nationalityCountryId: country?.id ?? null,
      passportNumber: get(4) ? get(4).toUpperCase() : null,
      passportIssuedOn: parseDate(r[5], line, errors),
      passportExpiresOn: parseDate(r[6], line, errors),
      visaTypeId: visaType?.id ?? null,
      specialRequests: [...new Set(specialRequests)],
      specialNote: get(9) || null,
    };
  });
  return { guests, errors };
}

/** Lưới cho file mẫu: tiêu đề + một dòng ví dụ. */
export function guestTemplateGrid(exampleVisaType?: string): string[][] {
  return [
    [...GUEST_HEADERS],
    ['NGUYEN VAN A', 'Việt Nam', '1990-05-20', 'M', 'C1234567', '2020-01-15', '2030-01-14', exampleVisaType ?? '', 'Ăn chay', ''],
  ];
}
