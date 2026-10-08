import { Check, Undo2 } from 'lucide-react';
import { useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusStamp } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { formatDateTime } from '@/lib/format';
import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import { isNotFound } from '@/lib/query';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { MatrixSkeleton } from '@/features/price-sheets/components/PriceMatrix';
import { usePriceSheet } from '@/features/price-sheets/hooks/use-price-sheets';
import type { PriceSheetDetail } from '@/features/price-sheets/services/price-sheet-view.types';
import { ApproveDialog } from '../components/ApproveDialog';
import { ReviewBanner } from '../components/ReviewBanner';
import { ReviewWorkspace } from '../components/ReviewWorkspace';
import { useReview } from '../hooks/use-review';
import { formatWaiting } from '../utils/review';

/** Màn duyệt (S15/S15b): ma trận chỉ đọc có cờ lệch cạnh PDF HĐ; Duyệt (HĐ ∩ mùa) hoặc Trả về (panel thay PDF). */
export function ApprovalReviewPage() {
  const { sheetId } = useParams();
  const { data, error, isLoading, refetch } = usePriceSheet(sheetId);
  useBreadcrumbLabel(data ? `${data.supplier.name} · ${data.season.name}` : null);

  if (isNotFound(error))
    return <NotFoundPage message="Không tìm thấy bảng giá cần duyệt." listTo="/approvals" />;
  if (error)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được bảng giá"
        action={
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  if (isLoading || !data)
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Đang tải bảng giá">
        <Skeleton className="h-7 w-80" />
        <Skeleton className="h-11 w-full" />
        <MatrixSkeleton />
      </div>
    );
  return <Review key={data.sheet.id} detail={data} />;
}

function Review({ detail }: { detail: PriceSheetDetail }) {
  const review = useReview(detail);
  const { sheet, supplier, contract, season, people } = detail;
  const dept = DEPARTMENT_LABELS[departmentOfServiceType(sheet.serviceType)];
  const submitter = people[sheet.submittedBy ?? sheet.createdBy];
  const returning = review.mode === 'return';

  return (
    <div className="flex h-[calc(100dvh-var(--size-topbar)-3rem)] min-h-[560px] flex-col gap-3">
      <PageHeader
        title={supplier.name}
        code={contract.code}
        status={
          <>
            <span className="text-table text-ink-2">{season.name}</span>
            <StatusStamp entity="priceSheet" status={sheet.status} />
          </>
        }
        description={[
          sheet.submittedAt && `${submitter ?? ''} gửi ${formatDateTime(sheet.submittedAt)}`,
          sheet.status === 'pending' && `chờ ${formatWaiting(sheet.submittedAt, Date.now())}`,
          `hàng đợi ${dept}`,
          'chỉ đọc',
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          review.canAct && (
            <>
              <Button
                variant="outline"
                className="border-danger [color:var(--danger)] hover:bg-danger-wash"
                aria-pressed={returning}
                onClick={returning ? review.actions.cancelReturn : review.actions.startReturn}
              >
                <Undo2 aria-hidden />
                Trả về
              </Button>
              <Button disabled={returning || !review.bounds} onClick={() => review.setApproveOpen(true)}>
                <Check aria-hidden />
                Duyệt
              </Button>
            </>
          )
        }
      />
      <ReviewBanner review={review} />
      <ReviewWorkspace review={review} />
      {review.bounds && review.approveOpen && (
        <ApproveDialog
          open
          onOpenChange={review.setApproveOpen}
          bounds={review.bounds}
          title={`${supplier.name} — ${season.name}`}
          cellCount={review.progress.filled}
          busy={review.approving}
          onConfirm={review.actions.confirmApprove}
        />
      )}
    </div>
  );
}
