import { respond } from '@/mocks/mock-utils';
import type { FeedbackReportService } from './feedback-report.service';
import type { FeedbackReport } from './feedback-report.types';

/** Dữ liệu mẫu cố định cho chế độ mock (BE thật tính từ feedback đã import, UC-D06). */
const SAMPLE: FeedbackReport = {
  criteria: [
    { code: 'GUIDE', name: 'Hướng dẫn viên' },
    { code: 'HOTEL', name: 'Khách sạn' },
    { code: 'MEAL', name: 'Ăn uống' },
    { code: 'OVERALL', name: 'Hài lòng chung' },
  ],
  total: {
    quotations: 2,
    responses: 5,
    averages: { GUIDE: 4.2, HOTEL: 3.4, MEAL: 3, OVERALL: 4 },
    overall: 3.65,
    averageRecommend: 8,
  },
  byTour: [
    {
      quotationId: 1,
      quotationNumber: 'BG-20261102-A1B2',
      tourName: 'Hạ Long 2N1Đ',
      partnerName: 'Seoul Travel',
      endDate: '2026-11-04',
      responses: 3,
      averages: { GUIDE: 4.67, HOTEL: 4, MEAL: 3.33, OVERALL: 4.33 },
      overall: 4.08,
      averageRecommend: 8.67,
    },
    {
      quotationId: 2,
      quotationNumber: 'BG-20261015-C3D4',
      tourName: 'Huế 3N2Đ',
      partnerName: 'Osaka Tours',
      endDate: '2026-10-18',
      responses: 2,
      averages: { GUIDE: 3.5, HOTEL: 2.5, MEAL: 2.5, OVERALL: 3.5 },
      overall: 3,
      averageRecommend: 7,
    },
  ],
  byPartner: [
    {
      partnerAgentId: 2,
      partnerName: 'Osaka Tours',
      quotations: 1,
      responses: 2,
      averages: { GUIDE: 3.5, HOTEL: 2.5, MEAL: 2.5, OVERALL: 3.5 },
      overall: 3,
      averageRecommend: 7,
    },
    {
      partnerAgentId: 1,
      partnerName: 'Seoul Travel',
      quotations: 1,
      responses: 3,
      averages: { GUIDE: 4.67, HOTEL: 4, MEAL: 3.33, OVERALL: 4.33 },
      overall: 4.08,
      averageRecommend: 8.67,
    },
  ],
  byMonth: [
    {
      month: '2026-11',
      quotations: 1,
      responses: 3,
      averages: { GUIDE: 4.67, HOTEL: 4, MEAL: 3.33, OVERALL: 4.33 },
      overall: 4.08,
      averageRecommend: 8.67,
    },
    {
      month: '2026-10',
      quotations: 1,
      responses: 2,
      averages: { GUIDE: 3.5, HOTEL: 2.5, MEAL: 2.5, OVERALL: 3.5 },
      overall: 3,
      averageRecommend: 7,
    },
  ],
  completedWithoutFeedback: [],
};

export const feedbackReportMock: FeedbackReportService = {
  get: () => respond(() => SAMPLE),
};
