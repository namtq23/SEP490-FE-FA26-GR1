import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { tourQuotationService } from '../services/tour-quotation.api';
import { TourError, TourPanel } from './TourUi';
import { formatDate } from '@/lib/format';

const STATUS: Record<string, string> = {
  DRAFT: 'Nháp',
  READY: 'Sẵn sàng',
  SENT: 'Đã gửi',
  CONFIRMED: 'Đã chốt',
  CANCELLED: 'Đã huỷ',
  ARCHIVED: 'Lưu trữ',
};
const LIMIT = 5;

/** Báo giá chính người xem đã tạo từ tour này (báo giá của seller khác không hiện). */
export function TourQuotationList({ tourId }: { tourId: string }) {
  const query = useQuery({
    queryKey: ['tour-quotations', tourId],
    queryFn: () => tourQuotationService.list(tourId),
  });
  const rows = query.data ?? [];
  return (
    <TourPanel title="Báo giá của tôi từ chương trình này">
      <TourError error={query.error} retry={() => void query.refetch()} />
      {query.isPending ? (
        <p>Đang tải…</p>
      ) : rows.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-body">
          {rows.slice(0, LIMIT).map((quote) => (
            <li key={quote.id} className="flex flex-col">
              <Link to={`/quotes/${quote.id}`} className="font-medium text-primary hover:underline">
                {quote.quotationNumber}
              </Link>
              <span className="text-caption text-ink-3">
                Khởi hành {formatDate(quote.startDate)} · {STATUS[quote.status] ?? quote.status}
              </span>
            </li>
          ))}
          {rows.length > LIMIT && (
            <li>
              <Link to="/quotes" className="text-caption text-primary hover:underline">
                Xem tất cả {rows.length} báo giá →
              </Link>
            </li>
          )}
        </ul>
      ) : (
        !query.error && <p className="text-caption text-ink-3">Chưa có báo giá nào từ tour này.</p>
      )}
    </TourPanel>
  );
}
