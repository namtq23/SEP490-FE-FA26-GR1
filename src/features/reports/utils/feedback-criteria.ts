import type { FeedbackReport } from '../services/feedback-report.types';

export interface CriterionRank {
  code: string;
  name: string;
  average: number | null;
  /** Tour có điểm tiêu chí này thấp nhất (tối đa `limit`), để lần ra NCC/HDV phụ trách. */
  lowestTours: { quotationId: number; tourName: string; partnerName: string; score: number }[];
}

/**
 * UC-D08 "theo tiêu chí": tiêu chí điểm thấp nhất lên đầu, kèm các tour chấm thấp nhất cho tiêu chí đó.
 * Tiêu chí chưa ai chấm xếp cuối.
 */
export function rankCriteria(report: FeedbackReport, limit = 3): CriterionRank[] {
  return report.criteria
    .map((c) => ({
      code: c.code,
      name: c.name,
      average: report.total.averages[c.code] ?? null,
      lowestTours: report.byTour
        .flatMap((t) => {
          const score = t.averages[c.code];
          return score === null || score === undefined
            ? []
            : [{ quotationId: t.quotationId, tourName: t.tourName, partnerName: t.partnerName, score }];
        })
        .sort((a, b) => a.score - b.score)
        .slice(0, limit),
    }))
    .sort((a, b) => (a.average ?? Infinity) - (b.average ?? Infinity));
}
