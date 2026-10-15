import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { useBreadcrumbLabel, useBreadcrumbTrailLabel } from '@/lib/breadcrumb-label';
import { formatDate } from '@/lib/format';
import { isNotFound } from '@/lib/query';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSupplier } from '@/features/suppliers/hooks/use-suppliers';
import { SurveySkeleton } from '../components/SurveySkeleton';
import { SurveyWorkspace } from '../components/SurveyWorkspace';
import { useSurvey } from '../hooks/use-surveys';
import { draftFromSurvey, type SurveyDraft } from '../utils/survey-form';
import { hotelMeta } from '../utils/survey-meta';

/** Phiếu khảo sát đã lưu (S09): người khảo sát sửa Nháp và nộp; Quản lý nhận xét phiếu Đã nộp; Đã nhận xét chỉ đọc. */
export function SurveyDetailPage() {
  const { supplierId, surveyId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, can } = usePermissions();
  const detail = useSurvey(surveyId);
  const supplier = useSupplier(supplierId);
  useBreadcrumbTrailLabel(supplierId && `/suppliers/${supplierId}`, supplier.data?.supplier.name);
  // Bản nháp chuyển từ trang "phiếu mới" (gõ thêm trong lúc tạo phiếu) — dùng một lần rồi xoá khỏi lịch sử.
  const [pending] = useState(
    () => (location.state as { pending?: SurveyDraft | null } | null)?.pending ?? null,
  );
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);
  useBreadcrumbLabel(detail.data ? `Khảo sát ${formatDate(detail.data.survey.surveyDate)}` : null);

  if (isNotFound(detail.error))
    return (
      <NotFoundPage
        message="Không tìm thấy phiếu khảo sát — có thể đường dẫn sai hoặc đã bị xoá."
        listTo={`/suppliers/${supplierId}?tab=surveys`}
      />
    );
  if (detail.isError || supplier.isError)
    return <Banner variant="danger" title="Chưa tải được phiếu khảo sát — Thử lại" />;
  if (!detail.data || !supplier.data || !user) return <SurveySkeleton />;

  const { survey, criteria, previous } = detail.data;
  const s = supplier.data;
  const canEdit =
    survey.status === 'draft' &&
    survey.surveyorId === user.id &&
    can('surveys.edit', { serviceType: 'hotel' });

  return (
    <SurveyWorkspace
      key={`${survey.id}:${survey.status}`}
      supplierId={s.supplier.id}
      supplierName={s.supplier.name}
      supplierMeta={hotelMeta(s)}
      criteria={criteria}
      previous={previous}
      previousSurveyor={detail.data.previousSurveyorName}
      survey={survey}
      surveyorName={detail.data.surveyorName}
      reviewerName={detail.data.reviewerName}
      canEdit={canEdit}
      canReview={can('surveys.review', { serviceType: 'hotel' })}
      initialDraft={canEdit && pending ? pending : draftFromSurvey(survey, criteria)}
      initiallyDirty={canEdit && !!pending}
    />
  );
}
