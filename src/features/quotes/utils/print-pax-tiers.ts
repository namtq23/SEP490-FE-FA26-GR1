import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { isOptionCode } from '../services/quotation-pax-tiers.adapter';
import type { SnapshotPaxTierPrices } from '../services/quotation-snapshot.api';
import type { OptionCode } from '../services/quotation.types';
import type { TierRow } from './pax-tiers';

/**
 * Bảng giá theo bậc đã chốt lúc gửi (export_snapshot.paxTierPrices, API trả camelCase) →
 * hàng `TierRow` dùng chung cho bản in A4 và text WeChat/Zalo.
 * Chỉ có giá bán/khách: không lưu/không in lãi hay cờ dưới sàn (đặt 0/false cho hợp kiểu dùng chung).
 */
export function snapshotTierRows(
  snapshot: SnapshotPaxTierPrices | null | undefined,
  detail: BackendQuotationDetail,
): TierRow[] | undefined {
  if (!snapshot || !snapshot.rows?.length) return undefined;
  // Bảng bậc tính tại số khách trả tiền THẤP NHẤT của bậc (min), nên FOC/khách suy từ min.
  const usd = (amount: number): number =>
    snapshot.currency === 'USD'
      ? amount
      : detail.exchangeRateBaseCurrency === 'USD'
        ? amount * detail.exchangeRate
        : NaN;
  return snapshot.rows.map((row) => ({
    tier: { min: row.min, max: row.max },
    paying: row.min,
    foc: row.foc ?? 0,
    cells: (row.cells ?? [])
      .filter((cell) => isOptionCode(cell.code))
      .map((cell) => ({
        code: cell.code as OptionCode,
        pricePerPaxUsd: usd(cell.pricePerPerson),
        marginPct: 0,
        belowFloor: false,
      })),
    notes: [],
  }));
}
