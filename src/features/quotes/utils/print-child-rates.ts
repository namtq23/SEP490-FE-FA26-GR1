import { CHILD_RATES, childPrice } from './child-pricing';
import type { PrintModel } from './print-content';
import type { PrintLabels } from './print-labels';

export interface PrintChildRow {
  /** "Từ 3 đến dưới 6 tuổi, ngủ chung giường với bố mẹ". */
  label: string;
  /** "Miễn phí" · "50% giá đoàn" · "Như người lớn". */
  rate: string;
  /** Giá một trẻ (USD) theo từng phương án, cùng thứ tự `model.options`; null = miễn phí. */
  prices: (number | null)[];
}

export function childRateLabel(L: PrintLabels, rate: number): string {
  if (rate <= 0) return L.childFree;
  if (rate >= 1) return L.childAsAdult;
  return L.childRate(Math.round(rate * 100));
}

/** Hàng bảng giá trẻ em của bản gửi khách; rỗng khi tắt hoặc chưa có phương án hợp lệ. */
export function printChildRows(model: PrintModel, L: PrintLabels): PrintChildRow[] {
  if (model.childRates === false || model.options.length === 0) return [];
  return CHILD_RATES.map(({ band, rate }) => ({
    label: L.childBands[band],
    rate: childRateLabel(L, rate),
    prices: model.options.map((o) => (rate <= 0 ? null : childPrice(o.pricePerPaxUsd, rate))),
  }));
}
