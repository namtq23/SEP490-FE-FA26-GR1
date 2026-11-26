import { httpClient } from '@/lib/http-client';
import type { FeedbackReportService } from './feedback-report.service';
import type { FeedbackReport } from './feedback-report.types';

export const feedbackReportApi: FeedbackReportService = {
  get: (filter) =>
    httpClient.get<FeedbackReport>('/feedback-report', {
      ...(filter.from ? { from: filter.from } : {}),
      ...(filter.to ? { to: filter.to } : {}),
    }),
};
