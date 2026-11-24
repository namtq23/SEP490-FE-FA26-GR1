import { Link, useParams } from 'react-router';
import { ForbiddenPage } from '@/app/pages/ForbiddenPage';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isNotFound } from '@/lib/query';
import { FeedbackImportPanel } from '../components/feedback/FeedbackImportPanel';
import { FeedbackLinksCard } from '../components/feedback/FeedbackLinksCard';
import { FeedbackSummaryView } from '../components/feedback/FeedbackSummaryView';
import { useFeedbackQuestions, useQuotationFeedback } from '../hooks/use-quotation-feedback';
import { useQuotation } from '../hooks/use-quotes';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import type { FulfilmentStage } from '../services/quotation.types';

/** UC-D04 + UC-D06 — Feedback của khách sau tour: link form của tour, nhập CSV, điểm trung bình. */
export function QuoteFeedbackPage() {
  const { quoteId = '' } = useParams();
  const { can, user } = usePermissions();
  const { data: quote, error, isLoading } = useQuotation(quoteId);
  if (isNotFound(error)) return <NotFoundPage message="Không tìm thấy báo giá." listTo="/quotes" />;
  if (error) return <Banner variant="danger" title="Chưa tải được báo giá" detail={error.message} />;
  if (isLoading || !quote) return <Skeleton className="h-96 w-full" />;
  if (!can('quotes.view_all') && quote.ownerId !== user?.id) return <ForbiddenPage />;
  if (!quote.apiDetail)
    return <Banner variant="info" title="Feedback chỉ có ở báo giá thật" detail="Báo giá mẫu không có feedback." />;
  return (
    <FeedbackView
      quoteId={quoteId}
      detail={quote.apiDetail}
      stage={quote.fulfilmentStage}
      canManage={can('quotes.edit', { ownerId: quote.ownerId })}
    />
  );
}

function FeedbackView({
  quoteId,
  detail,
  stage,
  canManage,
}: {
  quoteId: string;
  detail: BackendQuotationDetail;
  /** Bước vận hành (UC-D01): chỉ nhập feedback ở bước "Chờ feedback". */
  stage?: FulfilmentStage;
  canManage: boolean;
}) {
  const summary = useQuotationFeedback(quoteId);
  const questions = useFeedbackQuestions();
  const awaitingFeedback = detail.status === 'CONFIRMED' && stage === 'AWAITING_FEEDBACK';

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Feedback"
        code={`${detail.quotationNumber} · v${detail.versionNumber}`}
        description={`${detail.tourName ?? ''} · ${detail.partnerName ?? ''} · Mã tour trên form: ${detail.quotationNumber}`}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to={`/quotes/${quoteId}`}>← Báo giá</Link>
          </Button>
        }
      />

      <FeedbackLinksCard quoteId={quoteId} tourCode={detail.quotationNumber} />

      {!awaitingFeedback ? (
        <Banner
          variant="info"
          title={stage === 'DONE' ? 'Báo giá đã hoàn tất' : 'Chưa nhập được feedback'}
          detail={
            stage === 'DONE'
              ? 'Báo giá đã hoàn tất nên không nhập thêm feedback. Mở lại báo giá về bước “Chờ feedback” nếu cần.'
              : 'Feedback được nhập khi báo giá ở bước “Chờ feedback” (tour đã chạy xong). Chuyển bước ở màn báo giá.'
          }
        />
      ) : canManage ? (
        <FeedbackImportPanel quoteId={quoteId} />
      ) : null}

      {summary.isPending || questions.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : summary.error || questions.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được feedback"
          detail={(summary.error ?? questions.error)?.message}
        />
      ) : summary.data.count === 0 ? (
        <Banner variant="info" title="Chưa có phản hồi nào" detail="Nhập file CSV kết quả của Google Form hoặc 问卷星." />
      ) : (
        <FeedbackSummaryView summary={summary.data} questions={questions.data} />
      )}

    </div>
  );
}
