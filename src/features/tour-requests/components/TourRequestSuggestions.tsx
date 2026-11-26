import { useNavigate } from 'react-router';
import { RefreshCw, Sparkles } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import {
  useAcceptSuggestion,
  useProgressSteps,
  useSavedSuggestions,
  useSuggestTours,
} from '../hooks/use-tour-request-ai';
import type { TourRequest } from '../services/tour-requests.types';
import { aiErrorMessage, quoteHref } from '../utils/tour-request-ai';
import { SuggestionCard } from './SuggestionCard';
import s from './TourRequestUi.module.css';

const STEPS = ['Đang tìm chuyến giống…', 'Đang tính giá theo bảng giá…', 'Đang viết lý do gợi ý…'] as const;

/**
 * "Chuyến gợi ý" (UC-AI-01, spec BE-AIR §10): 3 tour gần yêu cầu nhất, mỗi thẻ có điểm, giá/khách ước tính so
 * ngân sách, lý do và khác biệt. "Tạo báo giá từ lịch trình này" mở form báo giá của tour với dữ liệu yêu cầu điền sẵn.
 */
export function TourRequestSuggestions({
  request: r,
  canWrite,
}: {
  request: TourRequest;
  canWrite: boolean;
}) {
  const navigate = useNavigate();
  const saved = useSavedSuggestions(r.id);
  const suggest = useSuggestTours(r.id);
  const accept = useAcceptSuggestion(r.id);
  const segments = useSegments();
  const step = useProgressSteps(suggest.isPending, STEPS, 3000);
  const result = suggest.data ?? saved.data;
  const candidates = result?.candidates ?? [];
  /** GET trả rỗng cả khi chưa tính lần nào → chỉ hiện "không có tour phù hợp" sau khi vừa tính. */
  const noMatch = !!suggest.data && candidates.length === 0;
  const markup = segments.data?.find((g) => Number(g.id) === r.marketSegmentId)?.markupMinPct ?? null;
  const gaps = [
    !r.areaIds.length && 'tỉnh/thành',
    !r.startDate && 'ngày đi',
    !r.marketSegmentId && 'thị trường khách',
  ].filter(Boolean);
  function openQuote(tourId: number) {
    // Ghi nhận lựa chọn để đo chất lượng; lỗi không chặn việc lập báo giá.
    accept.mutate(tourId);
    void navigate(quoteHref(r, tourId, markup));
  }
  return (
    <section id="ai-suggestions" className={s.panel} aria-label="Chuyến gợi ý">
      <div className={s.footer}>
        <div>
          <h2>Chuyến gợi ý</h2>
          <p className={s.subtle}>
            {result && candidates.length
              ? `Tính lúc ${formatDateTime(result.computedAt)} · giá do bảng giá tính, trợ lý chỉ viết lý do.`
              : 'Trợ lý tìm 3 lịch trình mẫu / chương trình đã chốt giống yêu cầu nhất và ước tính giá mỗi khách.'}
          </p>
        </div>
        {canWrite && (
          <Button
            variant={candidates.length ? 'outline' : 'default'}
            disabled={suggest.isPending || !r.areaIds.length}
            title={!r.areaIds.length ? 'Thêm tỉnh/thành cho yêu cầu để tìm chuyến' : undefined}
            onClick={() => suggest.mutate(candidates.length > 0)}
          >
            {candidates.length ? <RefreshCw aria-hidden /> : <Sparkles aria-hidden />}
            {suggest.isPending ? 'Đang tìm…' : candidates.length ? 'Tính lại' : 'Tìm chuyến giống'}
          </Button>
        )}
      </div>
      {gaps.length > 0 && (
        <p className={s.subtle}>
          Yêu cầu chưa có {gaps.join(', ')}
          {!r.areaIds.length
            ? ' — sửa yêu cầu để tìm chuyến.'
            : ' — gợi ý vẫn có nhưng chưa ước tính được giá.'}
        </p>
      )}
      {step && (
        <p role="status" className={s.progress}>
          <Sparkles aria-hidden size={16} /> {step}
        </p>
      )}
      {suggest.error && (
        <Banner variant="warning" title="Chưa tìm được chuyến" detail={aiErrorMessage(suggest.error)} />
      )}
      {noMatch && (
        <Banner variant="info" title="Chưa có lịch trình phù hợp" detail={result?.excluded.note ?? undefined} />
      )}
      {candidates.length > 0 && (
        <div className={s.cards}>
          {candidates.map((c) => (
            <SuggestionCard
              key={c.tourId}
              c={c}
              action={
                canWrite && <Button onClick={() => openQuote(c.tourId)}>Tạo báo giá từ lịch trình này →</Button>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
