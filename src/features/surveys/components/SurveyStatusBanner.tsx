import { Banner } from '@/components/common/Banner';
import { formatDateTime } from '@/lib/format';
import type { Survey } from '../services/survey.types';

/** Banner trạng thái phiếu (một banner mỗi trang): Đã nộp → chờ nhận xét; Đã nhận xét; nháp của người khác. */
export function SurveyStatusBanner({
  survey,
  surveyorName,
  reviewerName,
  canEdit,
}: {
  survey?: Survey;
  surveyorName: string;
  reviewerName?: string;
  canEdit: boolean;
}) {
  if (!survey) return null;
  if (survey.status === 'submitted' || survey.status === 'reviewed')
    return (
      <Banner
        variant="success"
        title="Đã hoàn thành"
        detail={`${surveyorName} hoàn thành${survey.submittedAt ? ` ${formatDateTime(survey.submittedAt)}` : ''}`}
      />
    );
  if (!canEdit)
    return (
      <Banner
        variant="info"
        title={`Phiếu nháp của ${surveyorName}`}
        detail="Chỉ người khảo sát sửa và nộp được phiếu này."
      />
    );
  return null;
}
