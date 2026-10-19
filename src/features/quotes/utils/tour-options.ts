import type { Id } from '@/types/common';
import type { OptionCode, Quotation, QuotationItem } from '../services/quotation.types';

/**
 * Phương án tour A/B/C (CAP-22) — tổng quát hoá phương án khách sạn cũ.
 * Mỗi dòng thuộc một **nhóm lựa chọn** (slot). Phương án X dùng dòng của X trong nhóm nếu có,
 * không thì dùng dòng A (dùng chung). Khách sạn mặc định cùng nhóm theo đêm, nên phương án KS cũ
 * (B ở đêm có KS A) giữ nguyên nghĩa: "phương án tour chỉ khác ở dòng KS".
 */
export const OPTION_CODES: OptionCode[] = ['A', 'B', 'C'];
export const MAX_OPTIONS = OPTION_CODES.length;

export function optionOf(item: Pick<QuotationItem, 'option'>): OptionCode {
  return item.option ?? 'A';
}

export function slotOf(item: Pick<QuotationItem, 'id' | 'slotId' | 'serviceType' | 'dayNo'>): string {
  return item.slotId ?? (item.serviceType === 'hotel' ? `night-${item.dayNo}` : item.id);
}

export interface OptionPlan {
  code: OptionCode;
  /** Dòng tính vào tổng của phương án. */
  itemIds: Id[];
  /** Ngày lưu trú (có KS ở phương án nào đó) mà phương án này không có KS. */
  missingDays: number[];
  /** Số dòng riêng của phương án (A: mọi dòng gốc). */
  ownCount: number;
}

type OptionSource = Pick<Quotation, 'items' | 'options'>;

/** Mã phương án đang có: A + khai báo + mã gặp trên dòng, theo thứ tự A/B/C. */
export function optionCodes(quote: OptionSource): OptionCode[] {
  const codes = new Set<OptionCode>(['A', ...quote.options.map((o) => o.code)]);
  quote.items.forEach((i) => codes.add(optionOf(i)));
  return OPTION_CODES.filter((c) => codes.has(c));
}

/** Nhóm lựa chọn theo thứ tự xuất hiện. */
export function groupSlots(items: QuotationItem[]): Map<string, QuotationItem[]> {
  const slots = new Map<string, QuotationItem[]>();
  for (const item of items) {
    const key = slotOf(item);
    slots.set(key, [...(slots.get(key) ?? []), item]);
  }
  return slots;
}

/** Dòng của phương án trong một nhóm: dòng riêng, không có thì dòng A. */
export function slotItemsFor(members: QuotationItem[], code: OptionCode): QuotationItem[] {
  const own = members.filter((i) => optionOf(i) === code);
  if (own.length > 0 || code === 'A') return own;
  return members.filter((i) => optionOf(i) === 'A');
}

export function planOptions(quote: OptionSource): OptionPlan[] {
  const slots = [...groupSlots(quote.items).values()];
  const lodgingDays = [
    ...new Set(quote.items.filter((i) => i.serviceType === 'hotel').map((i) => i.dayNo)),
  ].sort((a, b) => a - b);

  return optionCodes(quote).map((code) => {
    const chosen = slots.flatMap((members) => slotItemsFor(members, code));
    const hotelDays = new Set(chosen.filter((i) => i.serviceType === 'hotel').map((i) => i.dayNo));
    return {
      code,
      itemIds: chosen.map((i) => i.id),
      missingDays: lodgingDays.filter((d) => !hotelDays.has(d)),
      ownCount: quote.items.filter((i) => optionOf(i) === code).length,
    };
  });
}

/** Id dòng tính vào tổng của một phương án. */
export function optionItemIds(quote: OptionSource, code: OptionCode): Set<Id> {
  return new Set(planOptions(quote).find((p) => p.code === code)?.itemIds ?? []);
}

/** Phương án hợp lệ để đếm "≥2 phương án": đủ KS mọi đêm lưu trú và có ít nhất một dòng riêng. */
export function isValidOption(plan: OptionPlan): boolean {
  return plan.missingDays.length === 0 && plan.ownCount > 0;
}

/**
 * Đêm (đánh số theo ngày, 1…số đêm của tour) không có khách sạn nào ở bất kỳ phương án — kể cả dòng
 * KS nhiều đêm. `planOptions` chỉ xét các đêm đã có KS, nên đêm này phải cảnh báo riêng.
 */
export function nightsWithoutHotel(quote: Pick<Quotation, 'items' | 'nights'>): number[] {
  const covered = new Set<number>();
  for (const item of quote.items) {
    if (item.serviceType !== 'hotel') continue;
    for (let k = 0; k < Math.max(1, item.nights ?? 1); k++) covered.add(item.dayNo + k);
  }
  return Array.from({ length: Math.max(0, quote.nights) }, (_, i) => i + 1).filter((d) => !covered.has(d));
}

/** Tên ngắn tự động: KS khác biệt đầu tiên (tên NCC rút gọn), không có thì dịch vụ khác biệt đầu tiên. */
function autoLabels(quote: OptionSource): Map<OptionCode, string> {
  const slots = [...groupSlots(quote.items).values()]
    .filter((members) => new Set(members.map(optionOf)).size > 1)
    .sort((a, b) => Number(b[0].serviceType === 'hotel') - Number(a[0].serviceType === 'hotel'));
  const labels = new Map<OptionCode, string>();
  for (const members of slots) {
    for (const item of members) {
      const code = optionOf(item);
      const short =
        item.serviceType === 'hotel'
          ? (item.supplierName.split(' ')[0] ?? item.supplierName)
          : item.serviceName.split(' ').slice(0, 3).join(' ');
      if (!labels.has(code)) labels.set(code, short);
    }
  }
  return labels;
}

/** Tên hiển thị của phương án: tên Sale đặt, không có thì tên NCC khác biệt đầu tiên. */
export function optionNames(quote: OptionSource): Map<OptionCode, string> {
  const auto = autoLabels(quote);
  const out = new Map<OptionCode, string>();
  for (const code of optionCodes(quote)) {
    const name = quote.options.find((o) => o.code === code)?.name?.trim() || auto.get(code);
    if (name) out.set(code, name);
  }
  return out;
}

/** "B · 4★ trung tâm" hoặc "B". */
export function optionTitle(code: OptionCode, names: Map<OptionCode, string>): string {
  const name = names.get(code);
  return name ? `${code} · ${name}` : code;
}

/** Mã phương án mới còn trống; null khi đã đủ 3. */
export function nextOptionCode(quote: OptionSource): OptionCode | null {
  const used = new Set(optionCodes(quote));
  return OPTION_CODES.find((c) => !used.has(c)) ?? null;
}
