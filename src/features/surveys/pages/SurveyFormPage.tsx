import { ClipboardX } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { today } from '@/lib/clock';
import { useBreadcrumbLabel, useBreadcrumbTrailLabel } from '@/lib/breadcrumb-label';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSupplier } from '@/features/suppliers/hooks/use-suppliers';
import { SurveySkeleton } from '../components/SurveySkeleton';
import { SurveyWorkspace } from '../components/SurveyWorkspace';
import { useSurveyTemplate } from '../hooks/use-surveys';
import { emptyDraft } from '../utils/survey-form';
import { hotelMeta } from '../utils/survey-meta';

/** Phiếu khảo sát khách sạn mới (S09): lần lưu đầu tạo phiếu Nháp rồi chuyển sang URL của phiếu. */
export function SurveyFormPage() {
  const { supplierId } = useParams();
  const navigate = useNavigate();
  const { user, can } = usePermissions();
  const template = useSurveyTemplate(supplierId);
  const supplier = useSupplier(supplierId);
  useBreadcrumbTrailLabel(supplierId && `/suppliers/${supplierId}`, supplier.data?.supplier.name);
  useBreadcrumbLabel('Phiếu khảo sát mới');

  if (template.isError || supplier.isError)
    return <Banner variant="danger" title="Chưa tải được khung phiếu khảo sát — Thử lại" />;
  if (!template.data || !supplier.data || !user) return <SurveySkeleton />;

  const s = supplier.data;
  if (s.supplier.type !== 'hotel' || !can('surveys.edit', { serviceType: 'hotel' }))
    return (
      <EmptyState
        icon={ClipboardX}
        title={
          s.supplier.type !== 'hotel'
            ? 'Chỉ khảo sát khách sạn.'
            : 'Bạn không lập được phiếu khảo sát cho khách sạn này.'
        }
        action={
          <Button asChild variant="outline">
            <Link to={`/suppliers/${s.supplier.id}`}>Về hồ sơ {s.supplier.name}</Link>
          </Button>
        }
      />
    );

  const { criteria, previous } = template.data;
  return (
    <SurveyWorkspace
      supplierId={s.supplier.id}
      supplierName={s.supplier.name}
      supplierMeta={hotelMeta(s)}
      criteria={criteria}
      previous={previous}
      previousSurveyor={template.data.previousSurveyorName}
      surveyorName={user.name}
      canEdit
      canReview={false}
      initialDraft={emptyDraft(criteria, today())}
      onCreated={(created, latest) =>
        navigate(`/suppliers/${s.supplier.id}/surveys/${created.id}`, {
          replace: true,
          state: { pending: latest.dirty ? latest.draft : null },
        })
      }
    />
  );
}
