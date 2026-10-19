import { addDays, isWithin, parseISODate, toISODate } from '@/lib/dates';
import type { ISODate, ServiceType } from '@/types/common';
import type { PriceSheet } from '@/features/price-sheets/services/price-sheet.types';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { Region, Season } from '@/features/settings/services/catalog.types';
import type { Supplier } from '@/features/suppliers/services/supplier.types';
import type { CoverageCell, ReportKpis, ReportPeriod } from '../services/report.types';

export interface PeriodRange {
  from: ISODate;
  to: ISODate;
  label: string;
}

/** Kỳ báo cáo chứa `anchor`: Tháng · Quý · Năm. */
export function periodRange(period: ReportPeriod, anchor: ISODate): PeriodRange {
  const d = parseISODate(anchor);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const startMonth = period === 'month' ? m : period === 'quarter' ? m - (m % 3) : 0;
  const months = period === 'month' ? 1 : period === 'quarter' ? 3 : 12;
  const from = toISODate(new Date(Date.UTC(y, startMonth, 1)));
  const to = addDays(toISODate(new Date(Date.UTC(y, startMonth + months, 1))), -1);
  const label =
    period === 'month'
      ? `Tháng ${m + 1}/${y}`
      : period === 'quarter'
        ? `Quý ${Math.floor(m / 3) + 1}/${y}`
        : `Năm ${y}`;
  return { from, to, label };
}

/** Một ngày trong kỳ liền trước. */
export function previousAnchor(period: ReportPeriod, anchor: ISODate): ISODate {
  return addDays(periodRange(period, anchor).from, -1);
}

/** Một ngày trong kỳ liền sau. */
export function nextAnchor(period: ReportPeriod, anchor: ISODate): ISODate {
  return addDays(periodRange(period, anchor).to, 1);
}

export const inRange = (value: string | undefined, r: Pick<PeriodRange, 'from' | 'to'>) =>
  !!value && isWithin(value.slice(0, 10), r.from, r.to);

/** Doanh thu & giá vốn của một báo giá trong phạm vi báo cáo (mặc định: tổng chốt). */
export interface QuoteFigures {
  revenueUsd: number;
  costUsd: number;
}

export interface QuoteScope {
  /** Báo giá có thuộc phạm vi (vd có dịch vụ của bộ phận). */
  includes: (q: Quotation) => boolean;
  figures: (q: Quotation) => QuoteFigures;
}

export const COMPANY_SCOPE: QuoteScope = {
  includes: () => true,
  figures: (q) => ({
    revenueUsd: q.totalsSnapshot?.totalRevenueUsd ?? 0,
    costUsd: q.totalsSnapshot?.totalCostUsd ?? 0,
  }),
};

/** Báo giá còn hiệu lực (bản sửa thay bản đã gửi → chỉ tính bản mới). */
export const liveQuotes = (quotes: Quotation[]) => quotes.filter((q) => !q.supersededById);

/**
 * Chỉ số báo giá trong kỳ: số báo giá tạo mới; số xác nhận; tỷ lệ chốt = xác nhận / đã gửi trong kỳ;
 * doanh thu & lãi gộp = tổng chốt của báo giá xác nhận trong kỳ (theo phạm vi).
 */
export function quoteKpis(
  quotes: Quotation[],
  range: PeriodRange,
  scope: QuoteScope = COMPANY_SCOPE,
): Omit<ReportKpis, 'coveragePct'> {
  const live = liveQuotes(quotes).filter(scope.includes);
  const confirmed = live.filter((q) => q.status === 'confirmed' && inRange(q.confirmedAt, range));
  const sent = live.filter((q) => inRange(q.sentAt, range));
  const totals = confirmed.map(scope.figures);
  const revenueUsd = totals.reduce((s, f) => s + f.revenueUsd, 0);
  const grossMarginUsd = totals.reduce((s, f) => s + f.revenueUsd - f.costUsd, 0);
  return {
    quotesCount: live.filter((q) => q.revision === 0 && inRange(q.createdAt, range)).length,
    confirmedCount: confirmed.length,
    closeRatePct:
      sent.length > 0 ? (sent.filter((q) => q.status === 'confirmed').length / sent.length) * 100 : 0,
    revenueUsd,
    grossMarginUsd,
    marginPct: revenueUsd > 0 ? (grossMarginUsd / revenueUsd) * 100 : 0,
  };
}

/** Lưới độ phủ: ô = % NCC của khu vực có bảng Đã duyệt cho mùa. */
export function coverageGrid(input: {
  suppliers: Supplier[];
  sheets: PriceSheet[];
  regions: Region[];
  seasons: Season[];
  serviceTypes?: ServiceType[];
}): CoverageCell[] {
  const suppliers = input.suppliers.filter(
    (s) => s.status === 'active' && (!input.serviceTypes || input.serviceTypes.includes(s.type)),
  );
  const cells: CoverageCell[] = [];
  for (const region of input.regions) {
    const inRegion = suppliers.filter((s) => s.regionId === region.id);
    for (const season of input.seasons) {
      const approved = inRegion.filter((s) => hasApprovedSheet(input.sheets, s.id, season.id)).length;
      cells.push({
        regionId: region.id,
        seasonId: season.id,
        suppliersTotal: inRegion.length,
        suppliersApproved: approved,
        pct: inRegion.length ? (approved / inRegion.length) * 100 : 0,
      });
    }
  }
  return cells;
}

export function hasApprovedSheet(sheets: PriceSheet[], supplierId: string, seasonId: string): boolean {
  return sheets.some(
    (sh) =>
      sh.supplierId === supplierId &&
      sh.seasonId === seasonId &&
      (sh.status === 'approved' || sh.status === 'expired'),
  );
}

/** Độ phủ chung của một mùa (tổng NCC có bảng Đã duyệt / tổng NCC). */
export function coveragePct(cells: CoverageCell[], seasonId: string): number {
  const rows = cells.filter((c) => c.seasonId === seasonId);
  const total = rows.reduce((s, c) => s + c.suppliersTotal, 0);
  const ok = rows.reduce((s, c) => s + c.suppliersApproved, 0);
  return total ? (ok / total) * 100 : 0;
}
