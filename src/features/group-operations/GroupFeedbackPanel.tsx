import { FeedbackOpinions } from '@/features/tour-requests/components/FeedbackOpinions';
import { forwardRef } from 'react';
import { Banner } from '@/components/common/Banner';
import { Skeleton } from '@/components/ui/skeleton';
import { FeedbackFormCard } from '@/features/quotes/components/feedback/FeedbackFormCard';
import { FeedbackSummaryView } from '@/features/quotes/components/feedback/FeedbackSummaryView';
import { useFeedbackQuestions, useQuotationFeedback } from '@/features/quotes/hooks/use-quotation-feedback';
import type { Detail } from './types';

/**
 * Feedback của khách gắn với đoàn: link + QR form của hệ thống (khách tự gửi khi đoàn đang chạy / chờ
 * feedback), điểm trung bình và từng phản hồi. API feedback đi qua bản báo giá đang gắn với đoàn.
 */
export const GroupFeedbackPanel = forwardRef<HTMLElement, { group: Detail }>(function GroupFeedbackPanel(
  { group },
  ref,
) {
  const quoteId = String(group.quotationId ?? '');
  const summary = useQuotationFeedback(quoteId);
  const questions = useFeedbackQuestions();
  if (!group.quotationId) return null;
  return (
    <section ref={ref} className="bbk-group-plain flex min-w-0 flex-col gap-3" aria-label="Feedback của đoàn">
      <h2 className="text-section font-semibold text-ink">Feedback của khách</h2>
      <FeedbackFormCard quoteId={quoteId} />
      <FeedbackOpinions quotationId={Number(quoteId)} />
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
          detail="Gửi link hoặc cho khách quét QR ở trên; phản hồi hiện ở đây ngay khi khách gửi."
        />
      ) : (
        <FeedbackSummaryView summary={summary.data} questions={questions.data} />
      )}
    </section>
  );
});
