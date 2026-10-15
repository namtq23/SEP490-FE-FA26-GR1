import type { Quotation } from '../services/quotation.types';

/**
 * Bản sửa đổi (PM uỷ quyền): "Mở lại chỉnh sửa" một báo giá Đã gửi tạo "Bản sửa n" cùng mã,
 * bản đã gửi giữ chỉ đọc để đối chiếu. n = số bản sửa lớn nhất cùng mã + 1.
 */
export function nextRevisionNumber(quotes: Pick<Quotation, 'code' | 'revision'>[], code: string): number {
  const same = quotes.filter((q) => q.code === code).map((q) => q.revision);
  return same.length ? Math.max(...same) + 1 : 0;
}

/** Hậu tố mã của bản sửa ("Bản sửa 2"); rỗng với bản gốc. */
export function revisionLabel(revision: number): string {
  return revision > 0 ? `Bản sửa ${revision}` : '';
}

/** "BG-2026-0131 · Bản sửa 2" (mã mono kèm hậu tố). */
export function formatQuoteCode(code: string, revision: number): string {
  const suffix = revisionLabel(revision);
  return suffix ? `${code} · ${suffix}` : code;
}

/** Bản mới nhất cùng mã (bản không bị thay bởi bản sửa nào). */
export function latestRevision<T extends Pick<Quotation, 'code' | 'revision' | 'supersededById'>>(
  quotes: T[],
  code: string,
): T | undefined {
  return quotes
    .filter((q) => q.code === code && !q.supersededById)
    .sort((a, b) => b.revision - a.revision)[0];
}

/** Báo giá sửa được: Nháp và chưa bị thay bởi bản sửa. */
export function isEditableStatus(quote: Pick<Quotation, 'status' | 'supersededById'>): boolean {
  return quote.status === 'draft' && !quote.supersededById;
}
