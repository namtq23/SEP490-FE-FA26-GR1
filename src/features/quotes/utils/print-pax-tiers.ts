import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import type { PaxTierPricing } from '../services/quotation-pricing.api';
import type { SnapshotPaxTierPrices } from '../services/quotation-snapshot.api';

/** Bảng giá bậc trên bản in khách: chỉ giá/khách, không lãi hay cờ dưới sàn. */
export interface PrintPaxTierTable {
  currency: string;
  options: { code: string; name: string }[];
  rows: {
    min: number;
    max: number;
    foc: number;
    cells: { code: string; pricePerPerson: number }[];
  }[];
}

const hasRows = (rows: unknown[] | undefined): boolean => Array.isArray(rows) && rows.length > 0;

/** Bản đã gửi: đọc bảng đã chốt trong export_snapshot, không tính lại. */
export function fromSnapshot(value: SnapshotPaxTierPrices | undefined | null): PrintPaxTierTable | null {
  if (!value || !hasRows(value.rows)) return null;
  return {
    currency: value.currency,
    options: (value.options ?? []).map((option) => ({ code: option.code, name: option.name })),
    rows: value.rows.map((row) => ({
      min: row.min,
      max: row.max,
      foc: row.foc ?? 0,
      cells: (row.cells ?? []).map((cell) => ({ code: cell.code, pricePerPerson: cell.pricePerPerson })),
    })),
  };
}

/** Bản nháp: BE tính theo quy tắc hiện tại (không chốt). */
export function fromPricing(
  data: PaxTierPricing | undefined,
  detail: Pick<BackendQuotationDetail, 'options'>,
): PrintPaxTierTable | null {
  if (!data || !hasRows(data.tiers)) return null;
  const names = new Map(detail.options.map((option) => [option.code, option.name]));
  return {
    currency: data.currencyCode,
    options: data.options.map((option) => ({
      code: option.code,
      name: option.name || names.get(option.code) || '',
    })),
    rows: data.tiers.map((tier) => ({
      min: tier.min,
      max: tier.max,
      foc: tier.foc,
      cells: tier.cells.map((cell) => ({ code: cell.code, pricePerPerson: cell.pricePerPerson })),
    })),
  };
}
