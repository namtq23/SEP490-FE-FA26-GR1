import type { BackendQuotationDetail } from './quotation-detail.api';
import type { PaxTierPricing } from './quotation-pricing.api';
import type { OptionCode } from './quotation.types';
import type { TierRow } from '../utils/pax-tiers';

export const isOptionCode = (c: string): c is OptionCode => c === 'A' || c === 'B' || c === 'C';

/** Kết quả BE → hàng của bảng bậc dùng chung (US$, mã phương án A/B/C). */
export function toTierRows(data: PaxTierPricing, detail: BackendQuotationDetail): TierRow[] {
  const usd = (n: number) =>
    data.currencyCode === 'USD'
      ? n
      : detail.exchangeRateBaseCurrency === 'USD'
        ? n * detail.exchangeRate
        : NaN;
  return data.tiers.map((t) => ({
    tier: { min: t.min, max: t.max },
    paying: t.paying,
    foc: t.foc,
    cells: t.cells
      .filter((c) => isOptionCode(c.code))
      .map((c) => ({
        code: c.code as OptionCode,
        pricePerPaxUsd: usd(c.pricePerPerson),
        marginPct: c.marginPct,
        belowFloor: c.belowFloor,
      })),
    notes: t.notes.map((n) => ({
      code:
        n.code === 'VEHICLE_RESIZED'
          ? 'vehicle_resized'
          : n.code === 'VEHICLE_OVER_CAPACITY'
            ? 'vehicle_over_capacity'
            : 'vehicle_no_smaller',
      itemId: String(n.itemId),
      dayNo: n.dayNumber ?? 0,
      tone: n.tone,
      message: n.message,
    })),
  }));
}
