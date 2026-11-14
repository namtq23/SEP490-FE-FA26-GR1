import type { TourItem } from '../services/tours.types';
import { suggestQuantity } from './suggest-quantity';

export type QuoteService = TourItem & { day: number };
export interface QuantityRow {
  quantity: number | null;
  unit: string | null;
  times: number | null;
  /** true khi seller đã sửa tay số lượng — đổi số khách không ghi đè. */
  manual: boolean;
}
export type QuantityRows = Record<number, QuantityRow>;
export type QuantityErrors = Record<number, string>;

/** Dòng mới hoặc tính lại: số lượng theo công thức, đơn vị + số lần giữ nguyên nếu đã có. */
export function suggestRows(services: QuoteService[], guests: number, old: QuantityRows = {}, force = false) {
  const next: QuantityRows = {};
  for (const item of services) {
    const prev = old[item.id];
    const unit = prev?.unit ?? item.unit;
    const keepManual = prev?.manual && !force;
    next[item.id] = {
      unit,
      times: prev?.times ?? 1,
      manual: !!keepManual,
      quantity: keepManual
        ? prev!.quantity
        : suggestQuantity({ serviceCategory: item.serviceCategory, unit, quantity: item.quantity }, guests)
            .quantity,
    };
  }
  return next;
}

const positiveInt = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= 9999999999;

export function validateRows(services: QuoteService[], rows: QuantityRows): QuantityErrors {
  const errors: QuantityErrors = {};
  for (const item of services) {
    const row = rows[item.id];
    if (!row || !positiveInt(row.quantity)) errors[item.id] = 'Số lượng phải là số nguyên ≥ 1.';
    else if (!row.unit) errors[item.id] = 'Chọn đơn vị.';
    else if (!positiveInt(row.times)) errors[item.id] = 'Số lần / đêm phải là số nguyên ≥ 1.';
  }
  return errors;
}
