import type { OptionCode, Quotation, QuotationItem, TourOption } from '../services/quotation.types';
import { OPTION_CODES } from './tour-options';

/** Báo giá lưu theo cấu trúc cũ (kho mock v1): phương án khách sạn `hotelOptions` + `hotelOption`. */
type LegacyItem = QuotationItem & { hotelOption?: OptionCode };
export type LegacyQuotation = Omit<Quotation, 'options' | 'items'> & {
  options?: TourOption[];
  hotelOptions?: { code: OptionCode; label?: string }[];
  items: LegacyItem[];
};

function migrateItem(item: LegacyItem): QuotationItem {
  const { hotelOption, ...rest } = item;
  const code = rest.option ?? hotelOption;
  // Dòng A là dòng gốc dùng chung → không ghi phương án.
  return { ...rest, option: code && code !== 'A' ? code : undefined };
}

/**
 * Phương án KS cũ → phương án tour: dòng KS B/C giữ mã phương án, vẫn cùng nhóm theo đêm với KS A
 * (nên tổng từng phương án không đổi). Phương án khai báo mà chưa có dòng riêng và chưa đặt tên bị bỏ.
 * Chạy lại trên dữ liệu mới không đổi gì.
 */
export function migrateQuotation(quote: LegacyQuotation): Quotation {
  const { hotelOptions, options: current, ...rest } = quote;
  const items = quote.items.map(migrateItem);
  const declared: TourOption[] =
    current ?? (hotelOptions ?? []).map((o) => ({ code: o.code, name: o.label?.trim() || undefined }));
  const used = new Set(items.map((i) => i.option ?? 'A'));
  const options = OPTION_CODES.filter(
    (code) => code === 'A' || used.has(code) || declared.some((o) => o.code === code && o.name),
  ).map((code) => ({ code, name: declared.find((o) => o.code === code)?.name }));
  const selectedOption = options.some((o) => o.code === quote.selectedOption) ? quote.selectedOption : 'A';
  return { ...rest, items, options, selectedOption };
}
