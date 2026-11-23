import type { TourItem } from '../services/tours.types';
import { suggestQuantity } from './suggest-quantity';
import { defaultUnit } from './tour-items';

export type QuoteService = TourItem & { day: number };
/** Giá seller tự chọn từ Kho giá cho một dòng (gắn NCC cho riêng báo giá này). */
export interface ChosenPrice {
  id: number;
  supplier: string;
  service: string | null;
  /** Đơn vị tính của giá (ROOM, PERSON…): dòng báo giá dùng đúng đơn vị này. */
  unit: string;
  label: string;
}
export interface QuantityRow {
  quantity: number | null;
  unit: string | null;
  times: number | null;
  /** true khi seller đã sửa tay số lượng — đổi số khách không ghi đè. */
  manual: boolean;
  /** Giá chọn tay từ Kho giá; null/undefined = để BE tự khớp giá (hoặc chờ giá). */
  price?: ChosenPrice | null;
}
export type QuantityRows = Record<number, QuantityRow>;
/** Lỗi theo từng ô của một dòng (số lượng / đơn vị / số lần). */
export type QuantityRowErrors = Partial<Record<'quantity' | 'unit' | 'times', string>>;
export type QuantityErrors = Record<number, QuantityRowErrors>;

/** Dòng mới hoặc tính lại: số lượng theo công thức, đơn vị + số lần giữ nguyên nếu đã có. */
export function suggestRows(
  services: QuoteService[],
  guests: number,
  old: QuantityRows = {},
  force = false,
  /** Gợi ý từ BE (có xe đúng số chỗ) — ưu tiên hơn công thức địa phương. */
  suggestions?: ReadonlyMap<number, { quantity: number | null }>,
) {
  const next: QuantityRows = {};
  for (const item of services) {
    const prev = old[item.id];
    // Tour mẫu có thể để trống đơn vị (nhập lúc báo giá) → lấy đơn vị mặc định của loại dịch vụ.
    const unit = prev?.unit ?? item.unit ?? defaultUnit(item.serviceCategory);
    const keepManual = prev?.manual && !force;
    next[item.id] = {
      price: prev?.price ?? null,
      unit,
      times: prev?.times ?? 1,
      manual: !!keepManual,
      quantity: keepManual
        ? prev!.quantity
        : (suggestions?.get(item.id)?.quantity ??
          suggestQuantity({ serviceCategory: item.serviceCategory, unit, quantity: item.quantity }, guests)
            .quantity),
    };
  }
  return next;
}

const MAX_QUANTITY = 9_999_999_999;
const MAX_TIMES = 1000;

function intError(n: number | null, what: string, max: number) {
  if (n === null) return `Nhập ${what}.`;
  if (!Number.isFinite(n) || !Number.isInteger(n))
    return `${what[0]!.toUpperCase()}${what.slice(1)} phải là số nguyên.`;
  if (n < 1) return `${what[0]!.toUpperCase()}${what.slice(1)} tối thiểu là 1.`;
  if (n > max) return `${what[0]!.toUpperCase()}${what.slice(1)} tối đa ${max.toLocaleString('vi-VN')}.`;
  return undefined;
}

/** Kiểm tra từng dòng số lượng (khớp giới hạn BE: số lượng ≤ 9.999.999.999, số lần ≤ 1000). */
export function validateRows(services: QuoteService[], rows: QuantityRows): QuantityErrors {
  const errors: QuantityErrors = {};
  for (const item of services) {
    const row = rows[item.id];
    const e: QuantityRowErrors = {};
    const quantity = intError(row?.quantity ?? null, 'số lượng', MAX_QUANTITY);
    if (quantity) e.quantity = quantity;
    if (!row?.unit) e.unit = 'Chọn đơn vị.';
    const times = intError(row?.times ?? null, 'số lần / đêm', MAX_TIMES);
    if (times) e.times = times;
    if (Object.keys(e).length) errors[item.id] = e;
  }
  return errors;
}
