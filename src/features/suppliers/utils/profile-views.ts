import { rangesOverlap } from '@/lib/dates';
import { formatNumber } from '@/lib/format';
import type { Id, ISODate } from '@/types/common';
import type { PriceSheetRow } from '@/features/price-sheets/services/price-sheet-view.types';
import type { Season } from '@/features/settings/services/catalog.types';
import {
  MEAL_TYPE_LABELS,
  VISA_KIND_LABELS,
  VISA_SERVICE_TIER_LABELS,
  type ServiceItem,
} from '../services/service-item.types';
import type { SupplierContact } from '../services/supplier.types';
import type { ContractView } from '../services/supplier-view.types';

/** Dòng "Bảng giá theo mùa" ở tab Tổng quan: bảng mới nhất của mùa, hoặc ô trống "Chưa có giá". */
export interface SeasonSheetRow {
  season: Pick<Season, 'id' | 'name' | 'startDate' | 'endDate'>;
  sheet: PriceSheetRow | null;
  /** HĐ dùng để tạo bảng khi mùa chưa có giá (Hiệu lực/Sắp hết hạn/Đang đàm phán giao mùa). */
  contractId: Id | null;
}

/**
 * Mùa có bảng giá của NCC (phiên bản mới nhất) + mùa chưa kết thúc mà HĐ còn dùng được giao nhau nhưng chưa
 * có bảng. Sắp: mùa đang/sắp tới theo ngày bắt đầu, rồi mùa đã qua (gần nhất trước).
 */
export function seasonSheetRows(
  seasons: SeasonSheetRow['season'][],
  sheets: PriceSheetRow[],
  contracts: Pick<ContractView, 'id' | 'status' | 'validFrom' | 'validTo'>[],
  day: ISODate,
): SeasonSheetRow[] {
  const usable = contracts.filter((c) => c.status !== 'expired');
  const rows: SeasonSheetRow[] = [];
  for (const season of seasons) {
    const latest = sheets
      .filter((s) => s.sheet.seasonId === season.id)
      .sort(
        (a, b) => b.sheet.version - a.sheet.version || b.sheet.updatedAt.localeCompare(a.sheet.updatedAt),
      )[0];
    if (latest) {
      rows.push({ season, sheet: latest, contractId: latest.sheet.contractId });
      continue;
    }
    if (season.endDate < day) continue;
    const contract = usable.find((c) =>
      rangesOverlap(c.validFrom, c.validTo, season.startDate, season.endDate),
    );
    if (contract) rows.push({ season, sheet: null, contractId: contract.id });
  }
  const upcoming = rows
    .filter((r) => r.season.endDate >= day)
    .sort((a, b) => a.season.startDate.localeCompare(b.season.startDate));
  const past = rows
    .filter((r) => r.season.endDate < day)
    .sort((a, b) => b.season.startDate.localeCompare(a.season.startDate));
  return [...upcoming, ...past];
}

const num = (v: number, digits = 0) => formatNumber(v, Number.isInteger(v) ? 0 : digits);

/** Tóm tắt thuộc tính một mục dịch vụ: "2 khách · 38 m²", "30 km · 1,5 giờ · 29 chỗ"… */
export function serviceSummary(item: ServiceItem): string {
  switch (item.type) {
    case 'hotel':
      return [
        `${item.capacity} khách`,
        item.areaM2 ? `${num(item.areaM2, 1)} m²` : null,
        item.description ?? null,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'vehicle':
      return `${num(item.standardKm)} km · ${num(item.standardHours, 1)} giờ · ${item.seats} chỗ`;
    case 'restaurant':
      return [MEAL_TYPE_LABELS[item.mealType], `${num(item.standardUsd, 2)} US$`, item.cuisine].join(' · ');
    case 'attraction':
      return `${item.venue} · ${item.ticketType}`;
    case 'visa':
      // API thật: tên loại visa theo danh mục; mock dùng nhãn cố định. Số ngày 0 = chưa ghi nên không in.
      return [
        item.visaTypeName ?? VISA_KIND_LABELS[item.visaKind],
        item.countries.join(', '),
        item.airportCode,
        item.serviceTier ? VISA_SERVICE_TIER_LABELS[item.serviceTier] : null,
        item.processingDays > 0 ? `${item.processingDays} ngày` : null,
      ]
        .filter(Boolean)
        .join(' · ');
  }
}

/** Liên hệ chính lên đầu, giữ thứ tự còn lại. */
export function orderContacts<T extends Pick<SupplierContact, 'isPrimary'>>(contacts: T[]): T[] {
  return [...contacts].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
}

/** Liên kết Zalo từ số điện thoại (chỉ giữ chữ số, đổi 84 → 0). */
export function zaloLink(value: string): string | null {
  const digits = value.replace(/\D/g, '').replace(/^84/, '0');
  return digits.length >= 9 ? `https://zalo.me/${digits}` : null;
}

/** Liên kết gọi điện "tel:+84…" từ số người dùng nhập. */
export function telLink(value: string): string {
  return `tel:${value.replace(/[^\d+]/g, '')}`;
}
