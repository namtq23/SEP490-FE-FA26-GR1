import type { ISODate } from '@/types/common';
import type { QuotationStatus } from '../services/quotation.types';
import { stripVietnameseMarks } from '@/lib/places';

/** Lọc danh sách báo giá phía client (tab trạng thái có số đếm theo các bộ lọc còn lại). */
export interface QuoteListFilter {
  search: string;
  partner: string;
  /** Khởi hành từ/đến (yyyy-MM-dd), rỗng = không giới hạn. */
  from: ISODate | '';
  to: ISODate | '';
}

export type StatusTab = 'all' | QuotationStatus;

export const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'draft', label: 'Nháp' },
  { value: 'sent', label: 'Đã gửi' },
  { value: 'under_review', label: 'Đang xem xét' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'cancelled', label: 'Huỷ' },
];

export function isStatusTab(value: string | null): value is StatusTab {
  return STATUS_TABS.some((t) => t.value === value);
}

interface FilterableQuote {
  code: string;
  partnerName: string;
  tourName: string;
  departureDate: ISODate;
  status: QuotationStatus;
}

/** Bỏ dấu + chữ thường để tìm "ha noi" ra "Hà Nội". */
export function normalizeSearch(text: string): string {
  return stripVietnameseMarks(text).toLowerCase().trim();
}

export function matchesFilter(quote: FilterableQuote, f: QuoteListFilter): boolean {
  const q = normalizeSearch(f.search);
  if (q && !normalizeSearch(`${quote.code} ${quote.partnerName} ${quote.tourName}`).includes(q)) return false;
  if (f.partner && quote.partnerName !== f.partner) return false;
  if (f.from && quote.departureDate < f.from) return false;
  if (f.to && quote.departureDate > f.to) return false;
  return true;
}

/** Số báo giá theo tab (sau khi áp các bộ lọc khác). */
export function countByStatus(quotes: FilterableQuote[]): Record<StatusTab, number> {
  const counts: Record<StatusTab, number> = {
    all: 0,
    draft: 0,
    sent: 0,
    under_review: 0,
    confirmed: 0,
    cancelled: 0,
  };
  for (const q of quotes) {
    counts.all += 1;
    counts[q.status] += 1;
  }
  return counts;
}

/** Đối tác (không trùng) để chọn trong bộ lọc, sắp theo tiếng Việt. */
export function partnerOptions(quotes: Pick<FilterableQuote, 'partnerName'>[]): string[] {
  return [...new Set(quotes.map((q) => q.partnerName))].sort((a, b) => a.localeCompare(b, 'vi'));
}
