import type { Season } from '@/features/settings/services/catalog.types';

export interface AttractionEntrySelection {
  contractId: string;
  seasonId: string;
  year: string;
}
export interface AttractionEntryPeriod {
  from: string;
  to: string;
}
export const ANNUAL = 'annual';
export const NO_CONTRACT = 'none';
export const LEGACY_PERIOD = 'saved-period';
export function attractionPeriod(
  selection: AttractionEntrySelection,
  seasons: Season[],
  saved?: AttractionEntryPeriod,
): AttractionEntryPeriod | null {
  if (selection.seasonId === LEGACY_PERIOD) return saved ?? null;
  if (selection.seasonId === ANNUAL) {
    if (!/^\d{4}$/.test(selection.year) || +selection.year < 2000 || +selection.year > 2100) return null;
    return { from: `${selection.year}-01-01`, to: `${selection.year}-12-31` };
  }
  const season = seasons.find((s) => s.id === selection.seasonId && !s.disabled);
  return season ? { from: season.startDate, to: season.endDate } : null;
}
export function selectionForPrice(price: {
  priceContractId?: number | null;
  seasonId?: number | null;
  validFrom: string;
  validTo: string;
}): AttractionEntrySelection {
  const annual =
    price.validFrom.endsWith('-01-01') && price.validTo === `${price.validFrom.slice(0, 4)}-12-31`;
  return {
    contractId: price.priceContractId ? String(price.priceContractId) : NO_CONTRACT,
    seasonId: price.seasonId ? String(price.seasonId) : annual ? ANNUAL : LEGACY_PERIOD,
    year: price.validFrom.slice(0, 4),
  };
}
export function contractPeriodError(
  contract: { validFrom: string; validTo: string; negotiating: boolean } | undefined,
  selection: AttractionEntrySelection,
  period: AttractionEntryPeriod | null,
) {
  if (!period) return 'Chọn mùa hoặc năm áp dụng hợp lệ.';
  if (selection.contractId === NO_CONTRACT) return null;
  if (!contract) return 'Chọn hợp đồng của đúng nhà cung cấp.';
  if (contract.negotiating) return 'Hợp đồng đang đàm phán, chưa dùng để nhập giá.';
  return period.from < contract.validFrom || period.to > contract.validTo
    ? 'Hiệu lực mùa vượt hiệu lực hợp đồng đã chọn.'
    : null;
}
