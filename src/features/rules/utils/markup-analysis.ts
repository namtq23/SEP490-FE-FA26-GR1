import type { Id } from '@/types/common';
import type { Quotation, QuotationStatus } from '@/features/quotes/services/quotation.types';
import { optionItemIds } from '@/features/quotes/utils/tour-options';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import { seasonOn } from '@/features/settings/utils/season-utils';

/** Nguồn số liệu: chỉ báo giá Đã xác nhận, hoặc cả Đã gửi. */
export type MarkupSource = 'confirmed' | 'sent';

export type MarkupVerdict = 'below' | 'within' | 'above' | 'none';

/** Một nhóm phân tích markup (phân khúc, hoặc phân khúc × hạng sao × mùa). */
export interface MarkupGroup {
  key: string;
  segmentId: Id;
  /** Hạng sao chiếm nhiều phòng nhất trong phương án được chọn; null = báo giá không có khách sạn. */
  starTierId: Id | null;
  /** Mùa của ngày khởi hành. */
  seasonId: Id | null;
  quotesCount: number;
  costUsd: number;
  revenueUsd: number;
  actualPct: number | null;
  targetMinPct: number;
  targetMaxPct: number;
  /** Chênh so với khoảng mục tiêu (âm = dưới mức tối thiểu); 0 khi trong khoảng. */
  gapPct: number | null;
  verdict: MarkupVerdict;
  quotationIds: Id[];
  /** Báo giá đóng góp (bấm dòng → danh sách). */
  quotes: MarkupQuoteRef[];
}

export interface MarkupQuoteRef {
  id: Id;
  code: string;
  partnerName: string;
  departureDate: string;
  status: QuotationStatus;
  markupPct: number | null;
}

export interface MarkupAnalysis {
  bySegment: MarkupGroup[];
  cells: MarkupGroup[];
}

const STATUSES: Record<MarkupSource, QuotationStatus[]> = {
  confirmed: ['confirmed'],
  sent: ['sent', 'confirmed'],
};

/** Hạng sao chính của báo giá: hạng có nhiều đơn vị phòng nhất ở phương án được chọn. */
export function quoteStarTier(quote: Quotation): Id | null {
  const weight = new Map<Id, number>();
  const included = optionItemIds(quote, quote.selectedOption);
  quote.items
    .filter((i) => i.serviceType === 'hotel' && i.starTierId)
    .filter((i) => included.has(i.id))
    .forEach((i) => weight.set(i.starTierId as Id, (weight.get(i.starTierId as Id) ?? 0) + i.quantity));
  return [...weight.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function group(
  key: string,
  segment: MarketSegment,
  quotes: Quotation[],
  starTierId: Id | null,
  seasonId: Id | null,
): MarkupGroup {
  const costUsd = quotes.reduce((s, q) => s + (q.totalsSnapshot?.totalCostUsd ?? 0), 0);
  const revenueUsd = quotes.reduce((s, q) => s + (q.totalsSnapshot?.totalRevenueUsd ?? 0), 0);
  const actualPct = costUsd > 0 ? ((revenueUsd - costUsd) / costUsd) * 100 : null;
  const { markupMinPct: min, markupMaxPct: max } = segment;
  const gapPct =
    actualPct === null ? null : actualPct < min ? actualPct - min : actualPct > max ? actualPct - max : 0;
  const verdict: MarkupVerdict =
    actualPct === null ? 'none' : actualPct < min ? 'below' : actualPct > max ? 'above' : 'within';
  return {
    key,
    segmentId: segment.id,
    starTierId,
    seasonId,
    quotesCount: quotes.length,
    costUsd,
    revenueUsd,
    actualPct,
    targetMinPct: min,
    targetMaxPct: max,
    gapPct,
    verdict,
    quotationIds: quotes.map((q) => q.id),
    quotes: quotes.map((q) => {
      const cost = q.totalsSnapshot?.totalCostUsd ?? 0;
      const revenue = q.totalsSnapshot?.totalRevenueUsd ?? 0;
      return {
        id: q.id,
        code: q.code,
        partnerName: q.partnerName,
        departureDate: q.departureDate,
        status: q.status,
        markupPct: cost > 0 ? ((revenue - cost) / cost) * 100 : null,
      };
    }),
  };
}

/** Markup mục tiêu (khoảng của phân khúc) vs thực tế (tổng chốt) theo phân khúc × hạng sao × mùa. */
export function markupAnalysis(input: {
  quotes: Quotation[];
  segments: MarketSegment[];
  seasons: Season[];
  source: MarkupSource;
}): MarkupAnalysis {
  const quotes = input.quotes.filter(
    (q) => !q.supersededById && q.totalsSnapshot && STATUSES[input.source].includes(q.status),
  );
  const segments = [...input.segments].sort((a, b) => a.sortOrder - b.sortOrder);
  const bySegment = segments.map((s) =>
    group(
      s.id,
      s,
      quotes.filter((q) => q.segmentId === s.id),
      null,
      null,
    ),
  );
  const cells: MarkupGroup[] = [];
  for (const segment of segments) {
    const buckets = new Map<string, { star: Id | null; season: Id | null; quotes: Quotation[] }>();
    for (const q of quotes.filter((x) => x.segmentId === segment.id)) {
      const star = quoteStarTier(q);
      const season = seasonOn(input.seasons, q.departureDate)?.id ?? null;
      const key = `${segment.id}|${star ?? '-'}|${season ?? '-'}`;
      const bucket = buckets.get(key) ?? { star, season, quotes: [] };
      bucket.quotes.push(q);
      buckets.set(key, bucket);
    }
    buckets.forEach((b, key) => cells.push(group(key, segment, b.quotes, b.star, b.season)));
  }
  return { bySegment, cells };
}
