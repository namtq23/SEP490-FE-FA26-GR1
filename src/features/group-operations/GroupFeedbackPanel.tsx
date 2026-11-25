import { forwardRef } from 'react';
import { Banner } from '@/components/common/Banner';
import { Skeleton } from '@/components/ui/skeleton';
import { FeedbackImportPanel } from '@/features/quotes/components/feedback/FeedbackImportPanel';
import { FeedbackLinksCard } from '@/features/quotes/components/feedback/FeedbackLinksCard';
import { FeedbackSummaryView } from '@/features/quotes/components/feedback/FeedbackSummaryView';
import { useFeedbackQuestions, useQuotationFeedback } from '@/features/quotes/hooks/use-quotation-feedback';
import type { Detail } from './types';

/**
 * UC-D04 + UC-D06 — Feedback của khách gắn với đoàn: link form (mã tour = số báo giá), nhập CSV khi đoàn
 * "Chờ feedback", điểm trung bình. API feedback đi qua bản báo giá đang gắn với đoàn.
 */
export const GroupFeedbackPanel = forwardRef<HTMLElement, { group: Detail; canManage: boolean }>(
  function GroupFeedbackPanel({ group, canManage }, ref) {
    const quoteId = String(group.quotationId ?? '');
    const summary = useQuotationFeedback(quoteId);
    const questions = useFeedbackQuestions();
    const awaiting = group.status === 'AWAITING_FEEDBACK';
    if (!group.quotationId) return null;
    return (
      <section
        ref={ref}
        className="bbk-group-plain flex min-w-0 flex-col gap-3"
        aria-label="Feedback của đoàn"
      >
        <h2 className="text-section font-semibold text-ink">Feedback của khách</h2>
        <FeedbackLinksCard quoteId={quoteId} tourCode={group.quotationNumber ?? ''} />
        {awaiting ? (
          canManage && <FeedbackImportPanel quoteId={quoteId} />
        ) : (
          <Banner
            variant="info"
            title={group.status === 'DONE' ? 'Đoàn đã hoàn tất' : 'Chưa nhập được feedback'}
            detail={
              group.status === 'DONE'
                ? 'Đoàn đã hoàn tất nên không nhập thêm feedback. Mở lại đoàn về “Chờ feedback” nếu cần.'
                : 'Feedback được nhập khi đoàn ở trạng thái “Chờ feedback” (tour đã chạy xong).'
            }
          />
        )}
        {summary.isPending || questions.isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : summary.error || questions.error ? (
          <Banner
            variant="danger"
            title="Chưa tải được feedback"
            detail={(summary.error ?? questions.error)?.message}
          />
        ) : summary.data.count === 0 ? (
          <Banner
            variant="info"
            title="Chưa có phản hồi nào"
            detail="Nhập file CSV kết quả của Google Form hoặc 问卷星."
          />
        ) : (
          <FeedbackSummaryView summary={summary.data} questions={questions.data} />
        )}
      </section>
    );
  },
);
