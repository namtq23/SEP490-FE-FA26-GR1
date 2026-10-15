import { addDays, diffDays } from '@/lib/dates';
import { formatDate, formatMoney } from '@/lib/format';
import type { Id, ISODate, ISODateTime } from '@/types/common';
import type { QuotationStatus } from '@/features/quotes/services/quotation.types';
import type { DepartureRow, TaskItem } from '../services/dashboard.types';
import { localDateOf } from '@/lib/format';
import { paxText, quoteCode, sortTasks, whenText } from './task-helpers';

/** Đoàn sắp khởi hành = báo giá Đã xác nhận, khởi hành trong 30 ngày tới (EXPERIENCE › trang đích Sale). */
export const DEPARTURE_WINDOW_DAYS = 30;
/** Đã gửi quá số ngày này chưa phản hồi → thẻ đỏ (quá hạn). */
export const WAITING_OVERDUE_DAYS = 7;

/** Báo giá của Sale đã nối sẵn số liệu cần cho thẻ (giá/pax, cảnh báo lãi gộp dưới sàn). */
export interface QuoteFact {
  id: Id;
  code: string;
  revision: number;
  partnerName: string;
  tourName: string;
  status: QuotationStatus;
  departureDate: ISODate;
  pax: number;
  groupFoc: number;
  updatedAt: ISODateTime;
  sentAt?: ISODateTime;
  pricePerPaxUsd: number | null;
  /** "Lãi gộp 11,9% — dưới sàn 12% · cần +0,46 US$/pax". */
  marginWarning?: string;
}

function draftItem(q: QuoteFact, day: ISODate): TaskItem {
  const daysLeft = diffDays(day, q.departureDate);
  const departed = daysLeft < 0;
  return {
    id: `qd-${q.id}`,
    kind: 'quote_draft',
    title: `${q.partnerName} · ${q.tourName}`,
    code: quoteCode(q),
    status: { entity: 'quotation', status: 'draft' },
    reason: departed
      ? `Ngày khởi hành ${formatDate(q.departureDate)} đã qua · ${paxText(q.pax, q.groupFoc)}`
      : `Khởi hành ${formatDate(q.departureDate)} · ${paxText(q.pax, q.groupFoc)} · sửa lần cuối ${whenText(q.updatedAt, day)}`,
    warning: q.marginWarning,
    urgency: departed
      ? 'danger'
      : q.marginWarning || daysLeft <= DEPARTURE_WINDOW_DAYS
        ? 'warning'
        : 'normal',
    action: { label: 'Mở báo giá', to: `/quotes/${q.id}` },
    at: q.updatedAt,
  };
}

function sentItem(q: QuoteFact, day: ISODate): TaskItem {
  const sentDay = q.sentAt ? localDateOf(q.sentAt) : day;
  const waiting = Math.max(0, diffDays(sentDay, day));
  const price = q.pricePerPaxUsd === null ? '' : ` · ${formatMoney(q.pricePerPaxUsd, 'USD')}/pax`;
  return {
    id: `qs-${q.id}`,
    kind: 'quote_waiting',
    title: `${q.partnerName} · ${q.tourName}`,
    code: quoteCode(q),
    status: { entity: 'quotation', status: 'sent' },
    reason: `Gửi ${formatDate(sentDay)} · chờ phản hồi ${waiting} ngày · ${paxText(q.pax, q.groupFoc)}${price}`,
    urgency: waiting >= WAITING_OVERDUE_DAYS ? 'danger' : 'warning',
    action: { label: 'Mở', to: `/quotes/${q.id}` },
    confirmQuote: { id: q.id, code: quoteCode(q), partnerName: q.partnerName },
    at: q.sentAt,
  };
}

/** Sale: báo giá nháp · đã gửi chờ phản hồi (số ngày chờ) · đoàn sắp khởi hành (Đã xác nhận, 30 ngày tới). */
export function sellerWork(
  quotes: QuoteFact[],
  day: ISODate,
): { todo: TaskItem[]; departures: DepartureRow[] } {
  const todo = sortTasks([
    ...quotes.filter((q) => q.status === 'draft').map((q) => draftItem(q, day)),
    ...quotes.filter((q) => q.status === 'sent').map((q) => sentItem(q, day)),
  ]);
  const departures = quotes
    .filter((q) => q.status === 'confirmed')
    .map((q) => ({ q, daysLeft: diffDays(day, q.departureDate) }))
    .filter(({ daysLeft }) => daysLeft >= 0 && daysLeft <= DEPARTURE_WINDOW_DAYS)
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .map(({ q, daysLeft }) => ({
      id: q.id,
      code: quoteCode(q),
      partnerName: q.partnerName,
      departureDate: q.departureDate,
      daysLeft,
      pax: q.pax,
      groupFoc: q.groupFoc,
      pricePerPaxUsd: q.pricePerPaxUsd,
      link: `/quotes/${q.id}`,
    }));
  return { todo, departures };
}

/** "Xem tất cả" của Đoàn sắp khởi hành → danh sách báo giá lọc Đã xác nhận + khoảng khởi hành. */
export function departuresLink(day: ISODate): string {
  return `/quotes?status=confirmed&from=${day}&to=${addDays(day, DEPARTURE_WINDOW_DAYS)}`;
}
