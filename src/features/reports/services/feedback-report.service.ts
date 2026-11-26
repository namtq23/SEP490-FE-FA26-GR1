import { USE_MOCK } from '@/lib/config';
import { feedbackReportApi } from './feedback-report.api';
import { feedbackReportMock } from './feedback-report.mock';
import type { FeedbackReport, FeedbackReportFilter } from './feedback-report.types';

/** UC-D08 — báo cáo feedback cho Tổng quản. */
export interface FeedbackReportService {
  get(filter: FeedbackReportFilter): Promise<FeedbackReport>;
}

export const feedbackReportService: FeedbackReportService = USE_MOCK ? feedbackReportMock : feedbackReportApi;
