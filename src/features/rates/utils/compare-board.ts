import { formatDate, formatNumber } from '@/lib/format';
import { round2, toUsd } from '@/lib/money';
import type { Currency, FocPolicy, Id, ServiceType } from '@/types/common';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import type { RateEntry } from '../services/rate.types';
import { cheapestIndices, DEFAULT_EXCHANGE_RATE } from './rate-compare';
import { RATE_VALIDITY_LABELS } from './rate-validity';

/** Bảng so sánh ở trang Kho giá: tối đa 4 mục (CAP-20). Ngăn Kho giá trong báo giá giữ 3. */
export const MAX_BOARD = 4;

/** Một mục trong bảng so sánh = một mục dịch vụ của một NCC (giá lấy theo phân khúc đang so). */
export interface CompareItem {
  serviceItemId: Id;
  supplierId: Id;
  supplierName: string;
  serviceName: string;
  serviceType: ServiceType;
  regionId: Id;
  starTierId?: Id;
}

export function compareItemOf(e: RateEntry): CompareItem {
  return {
    serviceItemId: e.serviceItemId,
    supplierId: e.supplierId,
    supplierName: e.supplierName,
    serviceName: e.serviceName,
    serviceType: e.serviceType,
    regionId: e.regionId,
    starTierId: e.starTierId,
  };
}

/** Bật/tắt một mục; đủ 4 thì không thêm. */
export function toggleBoardItem(items: CompareItem[], item: CompareItem, max = MAX_BOARD): CompareItem[] {
  if (items.some((i) => i.serviceItemId === item.serviceItemId))
    return items.filter((i) => i.serviceItemId !== item.serviceItemId);
  return items.length >= max ? items : [...items, item];
}

/** Cùng loại dịch vụ → so theo dòng; khác loại → thẻ. */
export const sameType = (items: Pick<CompareItem, 'serviceType'>[]) =>
  new Set(items.map((i) => i.serviceType)).size <= 1;

/** Một cột của bảng: mục + ô áp dụng cho phân khúc đang so + thông tin NCC. */
export interface BoardColumn {
  item: CompareItem;
  entry: RateEntry | null;
  stars?: number;
  starTierName?: string;
  surveyScore?: number | null;
  regionName?: string;
}

export interface BoardCell {
  /** Chữ hiển thị ("—" khi không có giá trị); bỏ trống khi là tiền. */
  text?: string;
  /** Số tiền theo tiền tệ gốc (hiển thị qua MoneyText). */
  money?: { value: number; currency: Currency };
  /** ≈USD tham khảo khi tiền gốc là VND. */
  usd?: number;
  /** Dòng phụ chữ. */
  sub?: string;
}

export interface BoardRow {
  key: string;
  label: string;
  cells: BoardCell[];
  /** Chỉ số cột tốt nhất (đậm + dấu tích). */
  best: number[];
}

/** Chỉ số giá trị lớn nhất (≥2 giá trị để so). */
export function highestIndices(values: (number | null)[]): number[] {
  return cheapestIndices(values.map((v) => (v === null ? null : -v)));
}

/** FOC hào phóng hơn = ít đơn vị trả tiền hơn cho mỗi đơn vị tặng. */
const focRatio = (p: FocPolicy | null) => (p && p.free > 0 ? p.paid / p.free : null);

export function buildBoardRows(cols: BoardColumn[], exchangeRate = DEFAULT_EXCHANGE_RATE): BoardRow[] {
  const type = cols[0]?.item.serviceType;
  const valid = (c: BoardColumn) => c.entry?.validity === 'valid';
  // Giá chỉ so giữa các ô còn hiệu lực vào ngày dùng (giá cũ/sắp áp dụng không được coi là rẻ nhất).
  const usdIfValid = (c: BoardColumn, v: number | null | undefined) =>
    valid(c) && v != null && c.entry ? toUsd(v, c.entry.currency, exchangeRate) : null;
  const money = (c: BoardColumn, v: number | null | undefined): BoardCell => {
    if (!c.entry || v == null) return { text: '—' };
    const { currency } = c.entry;
    return {
      money: { value: v, currency },
      usd: currency === 'VND' ? round2(toUsd(v, currency, exchangeRate)) : undefined,
    };
  };
  const rows: BoardRow[] = [];
  // Mọi cột hoà nhau → không có "tốt nhất" (dấu tích ở mọi ô chỉ gây nhiễu).
  const push = (key: string, label: string, cells: BoardCell[], best: number[] = []) =>
    rows.push({ key, label, cells, best: best.length === cols.length ? [] : best });

  push(
    'net',
    'NET',
    cols.map((c) => money(c, c.entry?.net)),
    cheapestIndices(cols.map((c) => usdIfValid(c, c.entry?.net))),
  );
  if (type === 'hotel')
    push(
      'ss',
      'PT đơn',
      cols.map((c) => money(c, c.entry?.singleSupplement)),
      cheapestIndices(cols.map((c) => usdIfValid(c, c.entry?.singleSupplement))),
    );
  if (type === 'vehicle')
    push(
      'km',
      'Km phát sinh',
      cols.map((c) => money(c, c.entry?.extraKmPrice)),
      cheapestIndices(cols.map((c) => usdIfValid(c, c.entry?.extraKmPrice))),
    );
  if (type === 'hotel' || type === 'restaurant' || type === 'attraction')
    push(
      'foc',
      'FOC NCC',
      cols.map((c) => ({ text: formatFocPolicy(c.entry?.focPolicy, c.item.serviceType) || '—' })),
      cheapestIndices(cols.map((c) => focRatio(c.entry?.focPolicy ?? null))),
    );
  const validities = cols.map((c) => (c.entry ? c.entry.validity : null));
  push(
    'validity',
    'Hiệu lực ngày dùng',
    cols.map((c) => ({
      text: c.entry ? RATE_VALIDITY_LABELS[c.entry.validity] : 'Chưa có giá',
      sub: c.entry ? `${formatDate(c.entry.validFrom)} – ${formatDate(c.entry.validTo)}` : undefined,
    })),
    // Chỉ đánh dấu khi có mục không còn hiệu lực (tất cả như nhau thì không có "tốt nhất").
    validities.every((v) => v === 'valid') ? [] : validities.flatMap((v, i) => (v === 'valid' ? [i] : [])),
  );
  if (type === 'hotel')
    push(
      'star',
      'Hạng sao',
      cols.map((c) => ({ text: c.starTierName || '—' })),
      highestIndices(cols.map((c) => c.stars ?? null)),
    );
  push(
    'survey',
    'Điểm khảo sát',
    cols.map((c) => ({ text: c.surveyScore == null ? '—' : `${formatNumber(c.surveyScore, 2)}/5` })),
    highestIndices(cols.map((c) => c.surveyScore ?? null)),
  );
  push(
    'region',
    'Khu vực',
    cols.map((c) => ({ text: c.regionName || '—' })),
  );
  push(
    'contract',
    'HĐ',
    cols.map((c) => ({
      text: c.entry ? `${c.entry.contractCode} · v${c.entry.sheetVersion}` : '—',
      sub: c.entry ? `đến ${formatDate(c.entry.contractValidTo)}` : undefined,
    })),
  );
  return rows;
}
