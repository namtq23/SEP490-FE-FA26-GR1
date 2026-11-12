import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { tourQuotationService } from '../services/tour-quotation.api';
import { TourError, TourPanel } from './TourUi';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
export function TourQuotationList({ tourId }: { tourId: string }) {
  const query = useQuery({
    queryKey: ['tour-quotations', tourId],
    queryFn: () => tourQuotationService.list(tourId),
  });
  return (
    <TourPanel title="Báo giá của tour">
      <TourError error={query.error} retry={() => void query.refetch()} />
      {query.isPending ? (
        <p>Đang tải…</p>
      ) : query.data?.length ? (
        query.data.map((quote) => (
          <div key={quote.id}>
            <Button asChild variant="link">
              <Link to={`/quotes/${quote.id}/program`}>
                {quote.quotationNumber} v{quote.versionNumber} · {formatDate(quote.startDate)} ·{' '}
                {quote.status}
              </Link>
            </Button>
          </div>
        ))
      ) : (
        !query.error && <p>Chưa có báo giá từ tour này.</p>
      )}
    </TourPanel>
  );
}
