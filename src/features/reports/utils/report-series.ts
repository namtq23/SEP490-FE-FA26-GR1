import { addDays, parseISODate, toISODate } from '@/lib/dates';
import type { Id, ISODate } from '@/types/common';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type {
  MonthPoint,
  ReportPeriod,
  ReportQuoteRow,
  SegmentCloseRate,
  SegmentMarkup,
} from '../services/report.types';
import { inRange, liveQuotes, type PeriodRange, type QuoteScope } from './report-metrics';

const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

/** Các tháng hiển thị trên biểu đồ: 6 tháng tới hết kỳ (Năm: 12 tháng của năm). */
export function chartMonths(period: ReportPeriod, range: PeriodRange): string[] {
  const end = parseISODate(range.to);
  const count = period === 'year' ? 12 : 6;
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - (count - 1 - i), 1));
    return toISODate(d).slice(0, 7);
  });
}

function monthRange(month: string): Pick<PeriodRange, 'from' | 'to'> {
  const from = `${month}-01`;
  const d = parseISODate(from);
  const next = toISODate(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)));
  return { from, to: addDays(next, -1) };
}

/** Doanh thu, lãi gộp, lãi gộp % theo tháng (báo giá xác nhận trong tháng). */
export function monthlySeries(quotes: Quotation[], months: string[], scope: QuoteScope): MonthPoint[] {
  const live = liveQuotes(quotes).filter(scope.includes);
  return months.map((month) => {
    const r = monthRange(month);
    const confirmed = live.filter((q) => q.status === 'confirmed' && inRange(q.confirmedAt, r));
    const figs = confirmed.map(scope.figures);
    const revenueUsd = figs.reduce((s, f) => s + f.revenueUsd, 0);
    const grossMarginUsd = figs.reduce((s, f) => s + f.revenueUsd - f.costUsd, 0);
    return {
      month,
      label: `${month.slice(5, 7)}/${month.slice(2, 4)}`,
      revenueUsd,
      grossMarginUsd,
      marginPct: pct(grossMarginUsd, revenueUsd),
      confirmedCount: confirmed.length,
    };
  });
}

/** Tỷ lệ chốt theo phân khúc: trong số báo giá gửi trong kỳ, bao nhiêu đã xác nhận. */
export function closeRateBySegment(
  quotes: Quotation[],
  segments: MarketSegment[],
  range: PeriodRange,
  scope: QuoteScope,
): SegmentCloseRate[] {
  const sent = liveQuotes(quotes).filter((q) => scope.includes(q) && inRange(q.sentAt, range));
  return [...segments]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => {
      const rows = sent.filter((q) => q.segmentId === s.id);
      const confirmedCount = rows.filter((q) => q.status === 'confirmed').length;
      return {
        segmentId: s.id,
        sentCount: rows.length,
        confirmedCount,
        closeRatePct: pct(confirmedCount, rows.length),
      };
    });
}

/** Markup thực tế = (doanh thu − giá vốn) / giá vốn của báo giá xác nhận trong kỳ, theo phân khúc. */
export function segmentMarkup(
  quotes: Quotation[],
  segments: MarketSegment[],
  range: PeriodRange,
  scope: QuoteScope,
): SegmentMarkup[] {
  const confirmed = liveQuotes(quotes).filter(
    (q) => scope.includes(q) && q.status === 'confirmed' && inRange(q.confirmedAt, range),
  );
  return [...segments]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => {
      const figs = confirmed.filter((q) => q.segmentId === s.id).map(scope.figures);
      const cost = figs.reduce((t, f) => t + f.costUsd, 0);
      const revenue = figs.reduce((t, f) => t + f.revenueUsd, 0);
      return {
        segmentId: s.id,
        targetMinPct: s.markupMinPct,
        targetMaxPct: s.markupMaxPct,
        actualPct: cost > 0 ? ((revenue - cost) / cost) * 100 : null,
        quotesCount: figs.length,
      };
    });
}

/** Báo giá liên quan tới kỳ (tạo, gửi hoặc xác nhận trong kỳ) cho bảng chi tiết. */
export function reportQuoteRows(
  quotes: Quotation[],
  range: PeriodRange,
  scope: QuoteScope,
  ownerName: (id: Id) => string,
): ReportQuoteRow[] {
  return liveQuotes(quotes)
    .filter(scope.includes)
    .filter((q) => inRange(q.createdAt, range) || inRange(q.sentAt, range) || inRange(q.confirmedAt, range))
    .map((q) => {
      const f =
        q.status === 'confirmed' || q.status === 'sent' ? scope.figures(q) : { revenueUsd: 0, costUsd: 0 };
      const gross = f.revenueUsd - f.costUsd;
      return {
        id: q.id,
        code: q.revision ? `${q.code} · Bản sửa ${q.revision}` : q.code,
        partnerName: q.partnerName,
        segmentId: q.segmentId,
        ownerId: q.ownerId,
        ownerName: ownerName(q.ownerId),
        status: q.status,
        createdAt: q.createdAt,
        sentAt: q.sentAt,
        confirmedAt: q.confirmedAt,
        revenueUsd: f.revenueUsd,
        grossMarginUsd: gross,
        marginPct: pct(gross, f.revenueUsd),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Mùa cho lưới độ phủ: mùa chưa kết thúc trước kỳ (tối đa 4), sắp theo ngày bắt đầu. */
export function coverageSeasons(seasons: Season[], from: ISODate, limit = 4): Season[] {
  return [...seasons]
    .filter((s) => !s.disabled && s.endDate >= from)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, limit);
}
