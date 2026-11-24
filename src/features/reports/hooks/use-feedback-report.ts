import { useQuery } from '@tanstack/react-query';
import { feedbackReportService } from '../services/feedback-report.service';
import type { FeedbackReportFilter } from '../services/feedback-report.types';

/** UC-D08 — báo cáo feedback theo khoảng tháng kết thúc tour. */
export function useFeedbackReport(filter: FeedbackReportFilter) {
  return useQuery({
    queryKey: ['feedback-report', filter],
    queryFn: () => feedbackReportService.get(filter),
  });
}
