import type { FieldIssue } from './evisa-schema';
import { toLatinUpper, toPassportNo } from './evisa-schema';

/*
 * Trường phải duy nhất trong một đoàn — khớp BE `group-guests.service.ts › duplicate()`:
 * - Số hộ chiếu (bỏ khoảng trắng, không phân biệt hoa thường).
 * - Khách không có số hộ chiếu: họ tên (không dấu) + quốc tịch + ngày sinh.
 * - Ảnh hộ chiếu / chân dung: một tệp chỉ gắn cho một khách.
 * Không bắt duy nhất: email nhận kết quả (thường là email chung của đại lý), điện thoại (người nhà dùng chung).
 */
export interface IdentityGuest {
  id?: number;
  fullName: string;
  nationality: string;
  profile?: {
    passportNumber?: string;
    dateOfBirth?: string;
    portraitDocumentId?: number | null;
    passportDocumentId?: number | null;
  };
}

export function identityKey(g: IdentityGuest) {
  const passport = toPassportNo(g.profile?.passportNumber ?? '');
  if (passport) return `p:${passport}`;
  return `n:${toLatinUpper(g.fullName)}|${g.nationality.trim().toUpperCase()}|${g.profile?.dateOfBirth ?? ''}`;
}

const photos = (g: IdentityGuest) =>
  [g.profile?.passportDocumentId, g.profile?.portraitDocumentId].filter((id): id is number => !!id);

/** Lỗi trùng của một khách so với các khách khác trong đoàn (đã bỏ chính khách đang sửa). */
export function uniqueIssues(guest: IdentityGuest, others: IdentityGuest[]): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const key = identityKey(guest);
  // Chưa có số hộ chiếu lẫn họ tên (form mới mở) thì chưa so được.
  const blank = key.startsWith('n:') && !guest.fullName.trim();
  const same = blank ? undefined : others.find((o) => identityKey(o) === key);
  if (same)
    issues.push(
      key.startsWith('p:')
        ? { path: 'passportNumber', message: `Số hộ chiếu đã có ở khách ${same.fullName} trong đoàn` }
        : {
            path: 'fullName',
            message: `Trùng khách ${same.fullName} (cùng họ tên, quốc tịch, ngày sinh). Nhập số hộ chiếu hoặc ngày sinh để phân biệt, hoặc sửa hồ sơ đã có`,
          },
    );
  for (const slot of ['passportDocumentId', 'portraitDocumentId'] as const) {
    const id = guest.profile?.[slot];
    const owner = id ? others.find((o) => photos(o).includes(id)) : undefined;
    if (owner)
      issues.push({ path: slot, message: `Ảnh này đang gắn cho khách ${owner.fullName} — chọn ảnh khác` });
  }
  return issues;
}

/** Nhập Excel: dòng trùng nhau trong file hoặc trùng khách đã có trong đoàn. */
export function importDuplicates(
  rows: (IdentityGuest & { sourceRow: number })[],
  existing: IdentityGuest[],
): string[] {
  const problems: string[] = [];
  const seen = new Map<string, number>();
  for (const row of rows) {
    const key = identityKey(row);
    const label = `Dòng ${row.sourceRow} (${row.fullName})`;
    const what = key.startsWith('p:') ? 'số hộ chiếu' : 'họ tên + quốc tịch + ngày sinh';
    const old = existing.find((g) => identityKey(g) === key);
    if (old) problems.push(`${label}: trùng ${what} với khách đã có ${old.fullName}`);
    else if (seen.has(key)) problems.push(`${label}: trùng ${what} với dòng ${seen.get(key)}`);
    else seen.set(key, row.sourceRow);
  }
  return problems;
}
