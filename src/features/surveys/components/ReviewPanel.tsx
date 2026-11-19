import { MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime } from '@/lib/format';
import type { Survey } from '../services/survey.types';
import { useReviewSurvey } from '../hooks/use-surveys';

/** Nhận xét của Quản lý: ô nhận xét khi phiếu Đã nộp; sau đó hiện nhận xét + người + giờ (chỉ đọc). */
export function ReviewPanel({
  survey,
  reviewerName,
  canReview,
}: {
  survey: Survey;
  reviewerName?: string;
  canReview: boolean;
}) {
  const review = useReviewSurvey();
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (survey.status === 'reviewed')
    return (
      <section
        aria-labelledby="review-title"
        className="flex flex-col gap-2 rounded-xl border border-rule bg-sheet p-5 shadow-card"
      >
        <h2 id="review-title" className="inline-flex items-center gap-2 font-serif text-section text-ink">
          <MessageSquareText aria-hidden className="size-4 text-ink-3" />
          Nhận xét của Quản lý
        </h2>
        <p className="text-body text-ink">{survey.reviewComment}</p>
        <p className="text-caption text-ink-3">
          {reviewerName}
          {survey.reviewedAt ? ` · ${formatDateTime(survey.reviewedAt)}` : ''}
        </p>
      </section>
    );
  if (survey.status !== 'submitted' || !canReview) return null;

  const submit = () => {
    if (!comment.trim()) {
      setError('Nhập nhận xét trước khi lưu');
      return;
    }
    setError(null);
    review.mutate({ id: survey.id, comment: comment.trim() });
  };

  return (
    <section
      aria-labelledby="review-title"
      className="flex flex-col gap-2 rounded-xl border border-rule bg-sheet p-5 shadow-card"
    >
      <h2 id="review-title" className="font-serif text-section text-ink">
        Nhận xét của Quản lý
      </h2>
      <Label htmlFor="review-comment" className="text-caption font-semibold text-ink-2">
        Nhận xét <span className="font-normal text-ink-3">(bắt buộc)</span>
      </Label>
      <Textarea
        id="review-comment"
        rows={4}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? 'review-error' : undefined}
        placeholder="vd Đồng ý; theo dõi bữa sáng lần sau"
      />
      {error && (
        <p id="review-error" className="text-caption text-danger">
          {error}
        </p>
      )}
      <Button onClick={submit} disabled={review.isPending} className="self-end">
        Lưu nhận xét
      </Button>
    </section>
  );
}
