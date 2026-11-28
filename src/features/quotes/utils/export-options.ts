import type { Id } from '@/types/common';
import type { OptionCode, PrintLanguage } from '../services/quotation.types';
import { OPTION_CODES } from './tour-options';

/** Mức chi tiết bản gửi khách (CAP-24). */
export type ExportDetail = 'price' | 'itinerary' | 'services';

export interface ExportOptions {
  lang: PrintLanguage;
  /** Phương án đưa vào (1–3). */
  options: OptionCode[];
  detail: ExportDetail;
  /** Kèm bảng giá theo bậc số khách. */
  tiers: boolean;
  /** Kèm bảng giá trẻ em (theo giá/khách của từng phương án). */
  children: boolean;
}

export const EXPORT_DETAIL_LABELS: Record<ExportDetail, string> = {
  price: 'Chỉ giá/pax',
  itinerary: 'Kèm lịch trình',
  services: 'Kèm dịch vụ theo ngày',
};

const KEY = (quoteId: Id) => `bbk-travel:quote-export:${quoteId}`;
const LANGS: PrintLanguage[] = ['vi', 'en', 'zh'];
const DETAILS: ExportDetail[] = ['price', 'itinerary', 'services'];

/** Mặc định: mọi phương án hợp lệ, kèm dịch vụ theo ngày, kèm bậc pax. */
export function defaultExportOptions(available: OptionCode[], lang: PrintLanguage = 'vi'): ExportOptions {
  return {
    lang,
    options: available.length ? available : ['A'],
    detail: 'services',
    tiers: true,
    children: true,
  };
}

/** Chuẩn hoá tuỳ chọn đã nhớ theo phương án hiện có (phương án đã xoá bị bỏ). */
export function normalizeExportOptions(
  raw: Partial<ExportOptions> | null | undefined,
  available: OptionCode[],
): ExportOptions {
  const base = defaultExportOptions(available);
  if (!raw) return base;
  const options = OPTION_CODES.filter((c) => raw.options?.includes(c) && available.includes(c));
  return {
    lang: raw.lang && LANGS.includes(raw.lang) ? raw.lang : base.lang,
    options: options.length ? options : base.options,
    detail: raw.detail && DETAILS.includes(raw.detail) ? raw.detail : base.detail,
    tiers: typeof raw.tiers === 'boolean' ? raw.tiers : base.tiers,
    children: typeof raw.children === 'boolean' ? raw.children : base.children,
  };
}

/** Tuỳ chọn xuất được nhớ theo báo giá (trình duyệt này) — đọc/ghi an toàn khi bị chặn bộ nhớ. */
export function loadExportOptions(quoteId: Id): Partial<ExportOptions> | null {
  try {
    const raw = window.localStorage.getItem(KEY(quoteId));
    return raw ? (JSON.parse(raw) as Partial<ExportOptions>) : null;
  } catch {
    return null;
  }
}

export function saveExportOptions(quoteId: Id, value: ExportOptions): void {
  try {
    window.localStorage.setItem(KEY(quoteId), JSON.stringify(value));
  } catch {
    /* bộ nhớ bị chặn/đầy: chỉ mất phần nhớ tuỳ chọn */
  }
}
