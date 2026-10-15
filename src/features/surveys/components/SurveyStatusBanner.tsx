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
  if (survey.status === 'submitted')
    return (
      <Banner
        variant="warning"
        title="Chờ Quản lý nhận xét"
        detail={`${surveyorName} nộp${survey.submittedAt ? ` ${formatDateTime(survey.submittedAt)}` : ''} · phiếu chỉ đọc`}
      />
    );
  if (survey.status === 'reviewed')
    return (
      <Banner
        variant="success"
        title="Đã nhận xét"
        detail={`${reviewerName ?? 'Quản lý'}${survey.reviewedAt ? ` · ${formatDateTime(survey.reviewedAt)}` : ''} · phiếu chỉ đọc`}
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
