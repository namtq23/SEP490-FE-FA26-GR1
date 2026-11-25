import type { MockDb } from '@/mocks/db.types';
import { computeQuotation } from '@/features/quotes/utils/pricing';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { seasonOn } from '@/features/settings/utils/season-utils';
import type { Season } from '@/features/settings/services/catalog.types';
import type { ReportDashboard, ReportFilter, ReportKpis } from '../services/report.types';
import {
  coverageGrid,
  coveragePct,
  hasApprovedSheet,
  periodRange,
  previousAnchor,
  quoteKpis,
  type QuoteScope,
} from './report-metrics';
import { departmentScope } from './report-scope';
import {
  chartMonths,
  closeRateBySegment,
  coverageSeasons,
  monthlySeries,
  reportQuoteRows,
  segmentMarkup,
} from './report-series';

type ReportDb = Pick<
  MockDb,
  | 'quotations'
  | 'suppliers'
  | 'priceSheets'
  | 'regions'
  | 'seasons'
  | 'segments'
  | 'rules'
  | 'exceptions'
  | 'sharedRules'
  | 'users'
>;

/** Phạm vi theo bộ lọc: toàn công ty, hoặc theo loại dịch vụ của bộ phận (Quản lý). */
export function scopeFor(db: Readonly<ReportDb>, filter: Pick<ReportFilter, 'serviceTypes'>): QuoteScope {
  return departmentScope(filter.serviceTypes, (q) =>
    computeQuotation(
      q,
      buildPricingContext({
        rules: db.rules,
        exceptions: db.exceptions,
        sharedRules: db.sharedRules,
        seasons: db.seasons,
        onDate: q.departureDate,
      }),
    ),
  );
}

/** Mùa của thẻ "Độ phủ": mùa chứa ngày neo → mùa chứa ngày cuối kỳ → mùa kế tiếp bắt đầu trong/sau kỳ. */
export function coverageSeasonFor(seasons: Season[], anchor: string, range: { from: string; to: string }) {
  const active = seasons.filter((s) => !s.disabled);
  return (
    seasonOn(active, anchor) ??
    seasonOn(active, range.to) ??
    [...active]
      .filter((s) => s.startDate >= range.from)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ??
    null
  );
}

function kpis(db: Readonly<ReportDb>, filter: ReportFilter, scope: QuoteScope): ReportKpis {
  const range = periodRange(filter.period, filter.anchorDate);
  const season = coverageSeasonFor(db.seasons, filter.anchorDate, range);
  const cells = coverageGrid({
    suppliers: db.suppliers,
    sheets: db.priceSheets,
    regions: db.regions,
    seasons: db.seasons,
    serviceTypes: filter.serviceTypes,
  });
  return {
    ...quoteKpis(db.quotations, range, scope),
    coveragePct: season ? coveragePct(cells, season.id) : 0,
  };
}

/** Toàn bộ số liệu trang Báo cáo cho một kỳ — tính từ cùng kho với các màn khác. */
export function buildDashboard(db: Readonly<ReportDb>, filter: ReportFilter): ReportDashboard {
  const scope = scopeFor(db, filter);
  const range = periodRange(filter.period, filter.anchorDate);
  const months = chartMonths(filter.period, range);
  // Bảng chi tiết phủ cả các tháng trên biểu đồ (bấm cột tháng → lọc theo tháng đó).
  const windowFrom = `${months[0]}-01` < range.from ? `${months[0]}-01` : range.from;
  const seasons = coverageSeasons(db.seasons, range.from);
  const coverageSeason = coverageSeasonFor(db.seasons, filter.anchorDate, range);
  const cells = coverageGrid({
    suppliers: db.suppliers,
    sheets: db.priceSheets,
    regions: db.regions,
    seasons,
    serviceTypes: filter.serviceTypes,
  });
  const regionIds = new Set(cells.filter((c) => c.suppliersTotal > 0).map((c) => c.regionId));
  const floor = buildPricingContext({
    rules: [],
    exceptions: [],
    sharedRules: db.sharedRules,
    seasons: [],
    onDate: range.to,
  }).marginFloorPct;

  return {
    periodLabel: range.label,
    range: { from: range.from, to: range.to },
    current: kpis(db, filter, scope),
    previous: kpis(db, { ...filter, anchorDate: previousAnchor(filter.period, filter.anchorDate) }, scope),
    monthly: monthlySeries(db.quotations, months, scope),
    closeBySegment: closeRateBySegment(db.quotations, db.segments, range, scope),
    coverage: { regions: db.regions.filter((r) => regionIds.has(r.id)), seasons, cells },
    coverageSeason,
    coverageGaps: coverageSeason
      ? db.suppliers
          .filter((s) => s.status === 'active')
          .filter((s) => !filter.serviceTypes || filter.serviceTypes.includes(s.type))
          .filter((s) => !hasApprovedSheet(db.priceSheets, s.id, coverageSeason.id))
          .map((s) => ({ supplierId: s.id, supplierName: s.name, regionId: s.regionId, serviceType: s.type }))
      : [],
    markup: segmentMarkup(db.quotations, db.segments, range, scope),
    quotes: reportQuoteRows(
      db.quotations,
      { ...range, from: windowFrom },
      scope,
      (id) => db.users.find((u) => u.id === id)?.name ?? '',
    ),
    marginFloorPct: floor,
  };
}
