import { httpClient } from '@/lib/http-client';

/** Bảng giá bậc đã chốt lúc gửi (BE: export_snapshot.pax_tier_prices, API trả camelCase). */
export interface SnapshotPaxTierCell {
  code: string;
  pricePerPerson: number;
}

export interface SnapshotPaxTierRow {
  min: number;
  max: number;
  foc: number;
  cells: SnapshotPaxTierCell[];
}

export interface SnapshotPaxTierPrices {
  currency: string;
  options: { code: string; name: string }[];
  rows: SnapshotPaxTierRow[];
}

export interface QuotationSnapshotPayload {
  paxTiers?: { min: number; max: number }[];
  paxTierPrices?: SnapshotPaxTierPrices;
  [key: string]: unknown;
}

/** BE trả bản đã gửi (`final`) hoặc bản xem trước nếu chưa gửi. */
export interface QuotationSnapshot {
  final: boolean;
  sentAt: string | null;
  snapshot: QuotationSnapshotPayload | null;
}

export const getQuotationSnapshot = (id: string | number) =>
  httpClient.get<QuotationSnapshot>(`/quotations/${encodeURIComponent(String(id))}/snapshot`);
