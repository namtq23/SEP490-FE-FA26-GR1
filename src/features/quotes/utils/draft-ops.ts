import type { Id } from '@/types/common';
import type { QuotationItemPatch } from '../services/quotation.service';
import type { Quotation, QuotationHeaderInput, QuotationItem } from '../services/quotation.types';

/**
 * Bản nháp làm việc của Trình tạo báo giá: sửa tại chỗ được áp ngay lên bản sao (tính lại tức thì),
 * rồi tự lưu sau 2 giây. Các hàm ở đây thuần và khớp hành vi của service (mock/API).
 */
export interface PendingEdits {
  header: Partial<QuotationHeaderInput>;
  items: Record<Id, QuotationItemPatch>;
}

export const EMPTY_EDITS: PendingEdits = { header: {}, items: {} };

export function hasEdits(edits: PendingEdits): boolean {
  return Object.keys(edits.header).length > 0 || Object.keys(edits.items).length > 0;
}

/** Gộp `next` lên `base` (sửa sau thắng). */
export function mergeEdits(base: PendingEdits, next: PendingEdits): PendingEdits {
  const items = { ...base.items };
  for (const [id, patch] of Object.entries(next.items)) items[id] = { ...items[id], ...patch };
  return { header: { ...base.header, ...next.header }, items };
}

/** Áp một bản vá lên dòng — khách sạn: SL = phòng × đêm (như service). */
export function applyItemPatch(item: QuotationItem, patch: QuotationItemPatch): QuotationItem {
  const next = { ...item, ...patch };
  if (next.serviceType === 'hotel' && (patch.rooms !== undefined || patch.nights !== undefined)) {
    next.quantity = (next.rooms ?? 1) * (next.nights ?? 1);
  }
  return next;
}

/** Áp thông tin đoàn — đổi số ngày thì dựng lại lịch trình (giữ ngày cũ, thêm ngày trống). */
export function applyHeaderPatch(quote: Quotation, header: Partial<QuotationHeaderInput>): Quotation {
  const next: Quotation = { ...quote, ...header };
  if (header.days && header.days !== quote.itinerary.length) {
    next.itinerary = Array.from(
      { length: header.days },
      (_, i) => quote.itinerary[i] ?? { dayNo: i + 1, title: '' },
    );
    next.items = next.items.filter((i) => i.dayNo <= header.days!);
  }
  return next;
}

export function applyEdits(quote: Quotation, edits: PendingEdits): Quotation {
  if (!hasEdits(edits)) return quote;
  const withHeader = applyHeaderPatch(quote, edits.header);
  return {
    ...withHeader,
    items: withHeader.items.map((i) => (edits.items[i.id] ? applyItemPatch(i, edits.items[i.id]) : i)),
  };
}

/** Ngày lớn hơn `days` còn dịch vụ — chặn giảm số ngày làm mất dòng. */
export function daysWithItemsBeyond(items: Pick<QuotationItem, 'dayNo'>[], days: number): number[] {
  return [...new Set(items.filter((i) => i.dayNo > days).map((i) => i.dayNo))].sort((a, b) => a - b);
}

/** Id dòng mới sau một thao tác thêm (để cuộn tới và focus dòng mới đầu tiên). */
export function newItemIds(before: Pick<Quotation, 'items'>, after: Pick<Quotation, 'items'>): Id[] {
  const old = new Set(before.items.map((i) => i.id));
  return after.items.filter((i) => !old.has(i.id)).map((i) => i.id);
}
