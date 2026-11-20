import { useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { isNotFound } from '@/lib/query';
import { ForbiddenPage } from '@/app/pages/ForbiddenPage';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { PickTourView } from '../components/PickTourView';
import { QuoteBuilder } from '../components/QuoteBuilder';
import { useQuotation } from '../hooks/use-quotes';
import { formatQuoteCode } from '../utils/revision';
import { ApiQuotationView } from '../components/api-view/ApiQuotationView';

function BuilderSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Đang tải báo giá">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-7 w-96" />
      <Skeleton className="h-20 w-full" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_var(--spacing-summary-panel)]">
        <Skeleton className="h-[480px] w-full" />
        <Skeleton className="h-[480px] w-full" />
      </div>
    </div>
  );
}

function ExistingQuote({ quoteId }: { quoteId: string }) {
  const { can, user } = usePermissions();
  const { data: quote, error, isLoading, refetch } = useQuotation(quoteId);
  useBreadcrumbLabel(
    quote
      ? quote.apiDetail
        ? `${quote.code} · v${quote.apiDetail.versionNumber}`
        : formatQuoteCode(quote.code, quote.revision)
      : null,
  );

  if (isNotFound(error))
    return <NotFoundPage message="Không tìm thấy báo giá — có thể mã sai hoặc đã bị xoá." listTo="/quotes" />;
  if (error)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được báo giá"
        detail={error.message}
        action={
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  if (isLoading || !quote) return <BuilderSkeleton />;
  // Sale chỉ thấy báo giá của mình; Quản lý/Tổng quản xem tất cả (chỉ đọc).
  if (!can('quotes.view_all') && quote.ownerId !== user?.id) return <ForbiddenPage />;
  if (quote.apiDetail) return <ApiQuotationView quote={quote} detail={quote.apiDetail} />;
  return <QuoteBuilder key={quote.id} quote={quote} />;
}

/** /quotes/new → chọn tour mẫu (báo giá luôn gắn tour); /quotes/:id → Trình tạo báo giá (S18/S19). */
export function QuoteBuilderPage() {
  const { quoteId } = useParams();
  return quoteId ? <ExistingQuote quoteId={quoteId} /> : <PickTourView />;
}
