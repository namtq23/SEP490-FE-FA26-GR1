import { describe, expect, it } from 'vitest';
import type { FeedbackReport } from '../services/feedback-report.types';
import { rankCriteria } from './feedback-criteria';

const group = (averages: Record<string, number | null>) => ({
  responses: 1,
  averages,
  overall: null,
  averageRecommend: null,
});

const report: FeedbackReport = {
  criteria: [
    { code: 'GUIDE', name: 'Hướng dẫn viên' },
    { code: 'HOTEL', name: 'Khách sạn' },
    { code: 'SAFETY', name: 'An toàn' },
  ],
  total: { quotations: 3, ...group({ GUIDE: 4.5, HOTEL: 3, SAFETY: null }) },
  byTour: [
    {
      quotationId: 1,
      quotationNumber: 'BG-1',
      tourName: 'Hạ Long',
      partnerName: 'A',
      endDate: '2026-11-01',
      ...group({ GUIDE: 5, HOTEL: 4 }),
    },
    {
      quotationId: 2,
      quotationNumber: 'BG-2',
      tourName: 'Huế',
      partnerName: 'B',
      endDate: '2026-11-02',
      ...group({ GUIDE: 4, HOTEL: 2 }),
    },
    {
      quotationId: 3,
      quotationNumber: 'BG-3',
      tourName: 'Sa Pa',
      partnerName: 'C',
      endDate: '2026-11-03',
      ...group({ GUIDE: null, HOTEL: 3 }),
    },
  ],
  byPartner: [],
  byMonth: [],
  completedWithoutFeedback: [],
};

describe('rankCriteria (UC-D08)', () => {
  it('puts the weakest criterion first and unrated criteria last', () => {
    expect(rankCriteria(report).map((c) => [c.code, c.average])).toEqual([
      ['HOTEL', 3],
      ['GUIDE', 4.5],
      ['SAFETY', null],
    ]);
  });

  it('lists the lowest-scoring tours for each criterion, skipping tours without a score', () => {
    const [hotel, guide] = rankCriteria(report, 2);
    expect(hotel!.lowestTours.map((t) => [t.tourName, t.score])).toEqual([
      ['Huế', 2],
      ['Sa Pa', 3],
    ]);
    expect(guide!.lowestTours.map((t) => t.tourName)).toEqual(['Huế', 'Hạ Long']);
  });
});
