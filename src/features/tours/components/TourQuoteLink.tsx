import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import { useTourRequest } from '@/features/tour-requests/hooks/use-tour-requests';
import { quoteHref } from '@/features/tour-requests/utils/tour-request-ai';

/**
 * Nút "Tạo báo giá" của chương trình. Chương trình lập từ yêu cầu tour (gợi ý hoặc nháp AI) thì điền sẵn đối tác,
 * ngày đi, số khách, FOC, thị trường và markup giống link "Tạo báo giá từ tour này" (spec §6.5). Chưa tải được yêu
 * cầu (không có quyền, lỗi mạng) thì mở form trống như trước.
 */
export function TourQuoteLink({ tourId, tourRequestId }: { tourId: number; tourRequestId: number | null }) {
  const request = useTourRequest(tourRequestId ?? undefined);
  const segments = useSegments();
  const r = request.data;
  const markup = r
    ? (segments.data?.find((g) => Number(g.id) === r.marketSegmentId)?.markupMinPct ?? null)
    : null;
  return (
    <Button asChild>
      <Link to={r ? quoteHref(r, tourId, markup) : `/tours/${tourId}/quotation/new`}>Tạo báo giá</Link>
    </Button>
  );
}
