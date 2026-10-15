import { formatAmount, formatDateRange, formatDayMonth, formatNumber } from '@/lib/format';
import { SERVICE_UNIT_LABELS } from '@/lib/labels';
import { round2, toUsd } from '@/lib/money';
import type { Currency, Id, ISODate } from '@/types/common';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import type { RateEntry } from '../services/rate.types';
import { RATE_VALIDITY_LABELS } from './rate-validity';

/** Tỷ giá quy đổi mặc định khi chưa có cấu hình (VND/USD). */
export const DEFAULT_EXCHANGE_RATE = 26_000;
/** So sánh tối đa 3 mục (EXPERIENCE › So sánh Kho giá). */
export const MAX_COMPARE = 3;

/** Quy đổi sang tiền tệ còn lại để tham khảo: VND → ≈USD (cent), USD → ≈VND (đồng). */
export function approxOther(net: number, currency: Currency, rate = DEFAULT_EXCHANGE_RATE) {
  return currency === 'VND'
    ? { value: round2(toUsd(net, 'VND', rate)), currency: 'USD' as const }
    : { value: Math.round(net * rate), currency: 'VND' as const };
}

/** Bật/tắt một mục trong khay so sánh; đã đủ 3 thì không thêm. */
export function toggleCompare(selected: Id[], id: Id, max = MAX_COMPARE): Id[] {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  return selected.length >= max ? selected : [...selected, id];
}

/** Lý do không so sánh được (null = được). */
export function compareBlockReason(entries: Pick<RateEntry, 'serviceType'>[]): string | null {
  if (entries.length < 2) return 'Chọn ít nhất 2 mục để so sánh';
  if (new Set(entries.map((e) => e.serviceType)).size > 1) return 'Chỉ so sánh các mục cùng loại dịch vụ';
  return null;
}

/** Cờ trên dòng khi giá không áp dụng vào ngày dùng. */
export function validityFlag(entry: Pick<RateEntry, 'validity'>, useDate: ISODate): string | null {
  if (entry.validity === 'upcoming') return `Chưa áp dụng vào ${formatDayMonth(useDate)}`;
  if (entry.validity === 'expired') return `Hết hiệu lực trước ${formatDayMonth(useDate)}`;
  return null;
}

/** Chỉ số các ô rẻ nhất (≥2 giá trị để so); hoà thì tất cả. */
export function cheapestIndices(values: (number | null)[]): number[] {
  const present = values.filter((v): v is number => v !== null);
  if (present.length < 2) return [];
  const min = Math.min(...present);
  return values.flatMap((v, i) => (v !== null && Math.abs(v - min) < 1e-9 ? [i] : []));
}

export interface CompareCell {
  text: string;
  /** Giá trị quy USD để so (null = không so). */
  value: number | null;
}

export interface CompareRow {
  key: string;
  label: string;
  cells: CompareCell[];
  cheapest: number[];
}

interface CompareContext {
  segmentName: (segmentId: Id) => string;
  starTierName: (starTierId?: Id) => string;
  exchangeRate?: number;
}

const money = (v: number | null, currency: Currency): CompareCell => ({
  text: v === null ? '—' : formatAmount(v, currency),
  value: null,
});

export function buildCompareRows(entries: RateEntry[], ctx: CompareContext): CompareRow[] {
  const rate = ctx.exchangeRate ?? DEFAULT_EXCHANGE_RATE;
  const type = entries[0]?.serviceType;
  const usd = (v: number | null, c: Currency) => (v === null ? null : toUsd(v, c, rate));
  const numeric = (pick: (e: RateEntry) => number | null): CompareCell[] =>
    entries.map((e) => ({ ...money(pick(e), e.currency), value: usd(pick(e), e.currency) }));
  const unit = type ? `${entries[0].currency}${SERVICE_UNIT_LABELS[type]}` : '';
  const rows: Omit<CompareRow, 'cheapest'>[] = [];
  if (type === 'hotel')
    rows.push({
      key: 'star',
      label: 'Hạng sao',
      cells: entries.map((e) => text(ctx.starTierName(e.starTierId))),
    });
  rows.push({ key: 'service', label: 'Dịch vụ', cells: entries.map((e) => text(e.serviceName)) });
  rows.push({
    key: 'segment',
    label: 'Phân khúc',
    cells: entries.map((e) => text(ctx.segmentName(e.segmentId))),
  });
  rows.push({ key: 'net', label: `NET (${unit})`, cells: numeric((e) => e.net) });
  rows.push({
    key: 'approx',
    label: `≈ ${entries[0]?.currency === 'USD' ? 'VND' : 'USD'} (tỷ giá ${formatNumber(rate)})`,
    cells: entries.map((e) => {
      const other = approxOther(e.net, e.currency, rate);
      return { text: formatAmount(other.value, other.currency), value: usd(e.net, e.currency) };
    }),
  });
  if (type === 'hotel')
    rows.push({ key: 'ss', label: 'Phụ thu phòng đơn', cells: numeric((e) => e.singleSupplement) });
  if (type === 'vehicle')
    rows.push({ key: 'km', label: 'Km phát sinh', cells: numeric((e) => e.extraKmPrice) });
  if (type === 'hotel' || type === 'restaurant' || type === 'attraction')
    rows.push({
      key: 'foc',
      label: 'FOC NCC',
      cells: entries.map((e) => text(formatFocPolicy(e.focPolicy, e.serviceType) || '—')),
    });
  rows.push({
    key: 'validity',
    label: 'Hiệu lực',
    cells: entries.map((e) =>
      text(`${formatDateRange(e.validFrom, e.validTo)} · ${RATE_VALIDITY_LABELS[e.validity]}`),
    ),
  });
  rows.push({
    key: 'contract',
    label: 'HĐ',
    cells: entries.map((e) => text(`${e.contractCode} · v${e.sheetVersion}`)),
  });
  return rows.map((r) => ({ ...r, cheapest: cheapestIndices(r.cells.map((c) => c.value)) }));
}

function text(value: string): CompareCell {
  return { text: value, value: null };
}
