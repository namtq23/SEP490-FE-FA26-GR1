import { Link, Navigate, useParams } from 'react-router';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { isNotFound } from '@/lib/query';
import { groupHref } from '../utils/group-link';
import { useQuotation } from '../hooks/use-quotes';

/**
 * Feedback gắn với đoàn (không còn ở báo giá). Đường dẫn cũ /quotes/:id/feedback chuyển sang
 * tab Feedback của đoàn; báo giá chưa xác nhận thì chưa có đoàn.
 */
export function QuoteFeedbackPage() {
  const { quoteId = '' } = useParams();
  const { data: quote, error, isLoading } = useQuotation(quoteId);
  if (isNotFound(error)) return <NotFoundPage message="Không tìm thấy báo giá." listTo="/quotes" />;
  if (error) return <Banner variant="danger" title="Chưa tải được báo giá" detail={error.message} />;
  if (isLoading || !quote) return <Skeleton className="h-96 w-full" />;
  if (quote.groupId) return <Navigate replace to={groupHref(quote.groupId, 'feedback')} />;
  return (
    <div className="flex flex-col gap-section-gap">
      <Banner
        variant="info"
        title="Báo giá chưa có đoàn"
        detail="Feedback của khách gắn với đoàn. Đoàn được tạo khi khách xác nhận báo giá."
      />
      <div>
        <Button variant="outline" size="sm" asChild>
          <Link to={`/quotes/${quoteId}`}>← Báo giá</Link>
        </Button>
      </div>
    </div>
  );
}
