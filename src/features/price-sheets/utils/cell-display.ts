import { CURRENCY_SYMBOL, formatAmount, formatNumber, formatSignedPercent } from '@/lib/format';
import { SERVICE_UNIT_LABELS } from '@/lib/labels';
import type { Currency, ServiceType } from '@/types/common';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import {
  MEAL_TYPE_LABELS,
  VISA_KIND_LABELS,
  type ServiceItem,
} from '@/features/suppliers/services/service-item.types';
import type { PriceCell } from '../services/price-sheet.types';
import {
  ticketPublishedLabel,
  ticketPublishedPrice,
} from '@/features/suppliers/utils/ticket-published-price';
import { offerVsCommonPct } from './cell-price';
import { columnValue, fieldTitle, type MatrixField } from './matrix-columns';

/**
 * Biến thể ma trận theo loại dịch vụ (EXPERIENCE › bảng con "Biến thể ma trận"):
 * dòng phụ trong ô, chi tiết nhãn hàng và nhãn ARIA "{hàng} × {phân khúc}: {NET} {đơn vị}[, trạng thái]".
 */
export interface SubLine {
  text: string;
  tone?: 'warning';
}

/** Ô gọn (DESIGN › matrix-cell: NET + dòng phụ caption): tối đa 2 dòng phụ, mỗi dòng một hàng (cắt "…"). */
export interface CellSummary {
  /** Dòng 1: giá chung + % offer · dòng 2: chi tiết theo loại (PT đơn · FOC, km phát sinh…). */
  lines: SubLine[];
  /** Bản đầy đủ của các dòng phụ cho tooltip và nhãn ARIA. */
  details: string[];
}

const amount = (v: number, currency: Currency) => formatAmount(v, currency);
const VISITOR_LABELS: Record<string, string> = {
  ADULT: 'Người lớn',
  CHILD: 'Trẻ em',
  SENIOR: 'Người cao tuổi',
  INFANT: 'Trẻ nhỏ',
  STUDENT: 'Học sinh/sinh viên',
};

function offerPart(cell: PriceCell, type: ServiceType): { line: SubLine; detail: string } | null {
  const pct = offerVsCommonPct(cell);
  // Có offer nhưng thiếu giá chung: không đối chiếu được mức giảm, nhắc ngay trong ô.
  if (pct === null) {
    if (cell.offerPrice && !cell.commonPrice) {
      const offer = amount(cell.offerPrice, cell.currency);
      return {
        line: { text: 'Offer, chưa có giá chung', tone: 'warning' },
        detail: `Giá offer ${offer} — chưa nhập giá chung để đối chiếu`,
      };
    }
    return null;
  }
  if (cell.commonPrice === null) return null;
  const common = amount(cell.commonPrice, cell.currency);
  const signed = formatSignedPercent(pct, 1);
  if (pct > 0)
    return {
      line: { text: `Giá chung ${common} · ${signed}`, tone: 'warning' },
      detail: `Offer cao hơn giá chung ${formatNumber(pct, 0)}% (giá chung ${common})`,
    };
  if (type === 'visa')
    return { line: { text: `Offer ${signed}` }, detail: `Offer ${signed} so với giá chung ${common}` };
  return { line: { text: `Giá chung ${common} · ${signed}` }, detail: `Giá chung ${common} · ${signed}` };
}

/** Dòng theo loại: [bản gọn, bản đầy đủ…]. */
function typePart(
  cell: PriceCell,
  item: ServiceItem,
  net: number,
): { line: string; details: string[] } | null {
  const foc = cell.focPolicy ? `FOC ${formatFocPolicy(cell.focPolicy, item.type)}` : null;
  switch (item.type) {
    case 'hotel': {
      const single = cell.singleSupplement ? amount(cell.singleSupplement, cell.currency) : null;
      const parts = [single && `PT đơn ${single}`, foc].filter((x): x is string => !!x);
      if (!parts.length) return null;
      return {
        line: parts.join(' · '),
        details: [single && `Phụ thu phòng đơn ${single}`, foc].filter((x): x is string => !!x),
      };
    }
    case 'vehicle': {
      if (!cell.extraKmPrice) return null;
      const text = `Km phát sinh ${amount(cell.extraKmPrice, cell.currency)} ₫/km`;
      return { line: text, details: [text] };
    }
    case 'attraction': {
      const price = ticketPublishedPrice(item);
      const pct =
        price && price.currencyCode === cell.currency && price.netPrice > 0
          ? ((net - price.netPrice) / price.netPrice) * 100
          : null;
      const published = price
        ? `Công bố ${ticketPublishedLabel(item)}${pct ? ` · ${formatSignedPercent(pct, 0)}` : ''}`
        : 'Chưa có giá công bố';
      return {
        line: [published, foc].filter(Boolean).join(' · '),
        details: [published, foc].filter((x): x is string => !!x),
      };
    }
    case 'restaurant':
      return foc ? { line: foc, details: [foc] } : null;
    case 'visa':
      return null;
  }
}

/**
 * Ô của một cột con (GC hoặc Offer): giá của đúng cột đó + dòng phụ.
 * Cột Offer nói mức giảm so với giá chung; dòng phụ theo loại dịch vụ (PT đơn · FOC, km phát sinh)
 * thuộc cả ô nên chỉ hiện ở cột đang giữ giá NET, khỏi lặp hai lần.
 */
export function columnSummary(
  cell: PriceCell | undefined,
  item: ServiceItem,
  field: MatrixField,
  isNetColumn: boolean,
): CellSummary {
  const value = columnValue(cell, field);
  if (!cell || value === null) return { lines: [], details: [] };
  const offer = field === 'offerPrice' ? offerPart(cell, item.type) : null;
  const typed = isNetColumn ? typePart(cell, item, value) : null;
  return {
    lines: [offer?.line, typed && { text: typed.line }].filter((l): l is SubLine => !!l),
    details: [offer?.detail, ...(typed?.details ?? [])].filter((d): d is string => !!d),
  };
}

/** "lệch +37% so với mùa trước" · đầy đủ: "lệch +37% so với Thu–Đông 2025 (3.250.000)". */
export function deviationText(
  deviation: { pct: number; previousNet: number },
  currency: Currency,
  previousSeasonName?: string,
  full = false,
): string {
  const head = `lệch ${formatSignedPercent(deviation.pct, 0)} so với`;
  return full
    ? `${head} ${previousSeasonName ?? 'mùa trước'} (${amount(deviation.previousNet, currency)})`
    : `${head} ${previousSeasonName ?? 'mùa trước'}`;
}

/** Dòng chi tiết dưới tên hàng (cột cố định). */
export function itemDetail(item: ServiceItem): string {
  switch (item.type) {
    case 'hotel':
      return `${item.capacity} khách`;
    case 'vehicle':
      return `${formatNumber(item.standardKm)} km · ${formatNumber(item.standardHours, item.standardHours % 1 ? 1 : 0)} giờ · ${item.seats} chỗ`;
    case 'restaurant':
      return [
        `${MEAL_TYPE_LABELS[item.mealType]} · chuẩn ${formatNumber(item.standardUsd)} US$`,
        item.cuisine,
        item.dietarySupport.filter((d) => d !== item.cuisine).join(', ') || null,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'attraction':
      return [
        item.venue,
        VISITOR_LABELS[item.visitorCategory ?? ''] ?? item.visitorCategory,
        ticketPublishedLabel(item),
        item.eligibilityConditions,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'visa':
      return `${VISA_KIND_LABELS[item.visaKind]} · ${item.countries.join(', ')} · ${item.processingDays} ngày xử lý`;
  }
}

/** Tiêu đề cột hàng theo loại. */
export const ROW_HEADER_LABELS: Record<ServiceType, string> = {
  hotel: 'Hạng phòng',
  vehicle: 'Tuyến',
  restaurant: 'Suất ăn',
  attraction: 'Vé tham quan',
  visa: 'Dịch vụ visa',
};

/** Đơn vị ô, vd "VND/phòng/đêm", "USD/suất". */
export function unitLabel(type: ServiceType, currency: Currency): string {
  return `${currency}${SERVICE_UNIT_LABELS[type]}`;
}

const UNIT_WORDS: Record<ServiceType, string> = {
  hotel: 'mỗi phòng mỗi đêm',
  vehicle: 'mỗi chuyến',
  restaurant: 'mỗi suất',
  attraction: 'mỗi vé',
  visa: 'mỗi khách',
};

export function itemAriaLabel(item: ServiceItem): string {
  if (item.type === 'vehicle') return `${item.name} ${item.standardKm} km, ${item.seats} chỗ`;
  if (item.type === 'attraction') return `${item.venue} ${item.name}`;
  return item.name;
}

/** Nhãn ARIA ô của một cột con: "Deluxe Garden × Đông Á, Giá offer: 3.640.000 đồng mỗi phòng mỗi đêm". */
export function columnAriaLabel(
  item: ServiceItem,
  segmentName: string,
  field: MatrixField,
  cell: PriceCell | undefined,
  states: string[] = [],
): string {
  const value = columnValue(cell, field);
  const currency = cell?.currency ?? 'VND';
  const text =
    value === null
      ? 'chưa có giá'
      : `${amount(value, currency)} ${currency === 'VND' ? 'đồng' : 'đô la'} ${UNIT_WORDS[item.type]}`;
  return [`${itemAriaLabel(item)} × ${segmentName}, ${fieldTitle(field)}: ${text}`, ...states].join(', ');
}

/** "3.640.000 ₫" — dùng trong câu chữ (Σ, chip, toast). */
export function moneyLabel(value: number, currency: Currency): string {
  return `${amount(value, currency)} ${CURRENCY_SYMBOL[currency]}`;
}
