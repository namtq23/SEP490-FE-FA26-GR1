import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { useQuotationVersions } from '../hooks/use-quotation-versions';
import { useQuotation } from '../hooks/use-quotes';
import { useQuotationAccess } from '../hooks/use-quotation-access';
import { QuotationComparison } from '../components/api-view/QuotationComparison';

export function QuoteComparisonPage() {
  const { quoteId = '' } = useParams();
  const id = Number(quoteId);
  if (!Number.isSafeInteger(id) || id <= 0) return <p role="alert">Mã báo giá không hợp lệ.</p>;
  return <ComparisonLoader key={id} id={id} />;
}
function ComparisonLoader({ id }: { id: number }) {
  const history = useQuotationVersions(id);
  const quote = useQuotation(String(id));
  const access = useQuotationAccess(quote.data);
  if (history.isPending || quote.isPending || access.isLoading)
    return <p role="status">Đang tải phiên bản báo giá…</p>;
  if (history.error || quote.error || !quote.data)
    return (
      <div role="alert">
        Không tải được báo giá hoặc lịch sử phiên bản.{' '}
        <Button
          variant="outline"
          onClick={() => {
            void history.refetch();
            void quote.refetch();
          }}
        >
          Thử lại
        </Button>{' '}
        <Link to="/quotes">Danh sách báo giá</Link>
      </div>
    );
  if (!access.canView) return <p role="alert">Bạn không có quyền xem báo giá này.</p>;
  return (
    <QuotationComparison
      currentId={id}
      appliedId={history.data.appliedVersionId}
      versions={history.data.versions}
    />
  );
}
