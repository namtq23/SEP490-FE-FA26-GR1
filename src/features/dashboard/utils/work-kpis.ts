import { isWithin, parseISODate } from '@/lib/dates';
import type { ISODate } from '@/types/common';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { ReportKpis, ReportPeriod } from '@/features/reports/services/report.types';
import {
  periodRange,
  previousAnchor,
  quoteKpis,
  type PeriodRange,
} from '@/features/reports/utils/report-metrics';
import type { CoverageView, WorkKpi } from '../services/dashboard.types';

/** "tháng 10" · "quý 4" · "năm 2026" — nhãn kỳ trong tên thẻ KPI. */
export function periodNoun(period: ReportPeriod, day: ISODate): string {
  const d = parseISODate(day);
  if (period === 'month') return `tháng ${d.getUTCMonth() + 1}`;
  if (period === 'quarter') return `quý ${Math.floor(d.getUTCMonth() / 3) + 1}`;
  return `năm ${d.getUTCFullYear()}`;
}

export const inRange = (at: string | undefined, r: Pick<PeriodRange, 'from' | 'to'>) =>
  !!at && isWithin(at.slice(0, 10), r.from, r.to);

/** Số liệu báo giá của một tập báo giá trong kỳ chứa `day` và kỳ liền trước. */
function quoteStats(quotes: Quotation[], period: ReportPeriod, day: ISODate) {
  const cur = periodRange(period, day);
  const prev = periodRange(period, previousAnchor(period, day));
  const live = quotes.filter((q) => !q.supersededById);
  const sent = (r: PeriodRange) => live.filter((q) => inRange(q.sentAt, r)).length;
  return {
    cur: quoteKpis(quotes, cur),
    prev: quoteKpis(quotes, prev),
    sentCur: sent(cur),
    sentPrev: sent(prev),
  };
}

/** Sale: KPI cá nhân của tháng (S02). */
export function sellerKpis(myQuotes: Quotation[], day: ISODate): WorkKpi[] {
  const { cur, prev, sentCur, sentPrev } = quoteStats(myQuotes, 'month', day);
  return [
    {
      key: 'quotes',
      label: `Báo giá ${periodNoun('month', day)}`,
      value: cur.quotesCount,
      previous: prev.quotesCount,
      format: 'count',
      link: '/quotes',
    },
    {
      key: 'confirmed',
      label: 'Đã xác nhận',
      value: cur.confirmedCount,
      previous: prev.confirmedCount,
      format: 'count',
      link: '/quotes?status=confirmed',
    },
    {
      key: 'close-rate',
      label: 'Tỷ lệ chốt',
      value: sentCur ? cur.closeRatePct : null,
      previous: sentPrev ? prev.closeRatePct : null,
      format: 'percent',
      note: sentCur ? undefined : 'Chưa gửi báo giá nào trong tháng',
      link: '/quotes?status=sent',
    },
    {
      key: 'margin',
      label: 'Lãi gộp TB',
      value: cur.revenueUsd > 0 ? cur.marginPct : null,
      previous: prev.revenueUsd > 0 ? prev.marginPct : null,
      format: 'percent',
      note: cur.revenueUsd > 0 ? undefined : 'Chưa có báo giá xác nhận trong tháng',
      link: '/quotes?status=confirmed',
    },
  ];
}

export function coverageKpi(coverage: CoverageView | null, note: string, link?: string): WorkKpi {
  return {
    key: 'coverage',
    label: coverage ? `Độ phủ ${coverage.seasonName}` : 'Độ phủ giá',
    value: coverage && coverage.total ? coverage.pct : null,
    format: 'percent',
    note,
    link,
  };
}

/** Tổng quản: báo giá · tỷ lệ chốt · doanh thu · lãi gộp % (theo kỳ chọn) · độ phủ mùa kế (S05). */
export function headKpis(
  quotes: Quotation[],
  coverageNext: CoverageView | null,
  period: ReportPeriod,
  day: ISODate,
): WorkKpi[] {
  const { cur, prev, sentCur, sentPrev } = quoteStats(quotes, period, day);
  const link = (metric: string) => `/reports?metric=${metric}&period=${period}`;
  return [
    {
      key: 'quotes',
      label: `Báo giá ${periodNoun(period, day)}`,
      value: cur.quotesCount,
      previous: prev.quotesCount,
      format: 'count',
      link: link('quotes'),
    },
    {
      key: 'close-rate',
      label: 'Tỷ lệ chốt',
      value: sentCur ? cur.closeRatePct : null,
      previous: sentPrev ? prev.closeRatePct : null,
      format: 'percent',
      note: sentCur ? undefined : 'Chưa gửi báo giá nào trong kỳ',
      link: link('close-rate'),
    },
    {
      key: 'revenue',
      label: 'Doanh thu',
      value: cur.revenueUsd,
      previous: prev.revenueUsd,
      format: 'usd',
      link: link('revenue'),
    },
    {
      key: 'margin',
      label: 'Lãi gộp',
      value: cur.revenueUsd > 0 ? cur.marginPct : null,
      previous: prev.revenueUsd > 0 ? prev.marginPct : null,
      format: 'percent',
      note: cur.revenueUsd > 0 ? undefined : 'Chưa có báo giá xác nhận trong kỳ',
      link: link('margin'),
    },
    coverageKpi(coverageNext, `mục tiêu ${coverageNext?.targetPct ?? 90}%`, link('coverage')),
  ];
}

/**
 * Tổng quản (ghép từ `/reports/dashboard` — không có báo giá từng cái để tính như `headKpis`):
 * cùng 5 KPI (báo giá · tỷ lệ chốt · doanh thu · lãi gộp · độ phủ mùa kế), lấy trực tiếp từ
 * `ReportKpis` kỳ hiện tại/kỳ trước đã BE tính sẵn.
 */
export function headKpisFromReport(
  cur: ReportKpis,
  prev: ReportKpis,
  coverageNext: CoverageView | null,
  period: ReportPeriod,
  day: ISODate,
): WorkKpi[] {
  const link = (metric: string) => `/reports?metric=${metric}&period=${period}`;
  return [
    {
      key: 'quotes',
      label: `Báo giá ${periodNoun(period, day)}`,
      value: cur.quotesCount,
      previous: prev.quotesCount,
      format: 'count',
      link: link('quotes'),
    },
    {
      key: 'close-rate',
      label: 'Tỷ lệ chốt',
      value: cur.quotesCount > 0 ? cur.closeRatePct : null,
      previous: prev.quotesCount > 0 ? prev.closeRatePct : null,
      format: 'percent',
      note: cur.quotesCount > 0 ? undefined : 'Chưa có báo giá nào trong kỳ',
      link: link('close-rate'),
    },
    {
      key: 'revenue',
      label: 'Doanh thu',
      value: cur.revenueUsd,
      previous: prev.revenueUsd,
      format: 'usd',
      link: link('revenue'),
    },
    {
      key: 'margin',
      label: 'Lãi gộp',
      value: cur.revenueUsd > 0 ? cur.marginPct : null,
      previous: prev.revenueUsd > 0 ? prev.marginPct : null,
      format: 'percent',
      note: cur.revenueUsd > 0 ? undefined : 'Chưa có báo giá xác nhận trong kỳ',
      link: link('margin'),
    },
    coverageKpi(coverageNext, `mục tiêu ${coverageNext?.targetPct ?? 90}%`, link('coverage')),
  ];
}
