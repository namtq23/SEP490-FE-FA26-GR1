import type { DraftTarget } from './ItineraryDraftPanel';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { RefreshCw, Sparkles } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatNumber } from '@/lib/format';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import {
  useAcceptSuggestion,
  useProgressSteps,
  useSavedSuggestions,
  useSuggestTours,
} from '../hooks/use-tour-request-ai';
import type { TourRequest } from '../services/tour-requests.types';
import { aiErrorMessage, quoteHref } from '../utils/tour-request-ai';
import { canCompose } from '../utils/itinerary-draft';
import { itineraryOf } from '../utils/request-itinerary';
import {
  arrangeSuggestions,
  countBySide,
  type BudgetFilter,
  type SuggestionSort,
} from '../utils/suggestion-budget';
import { SuggestionCard } from './SuggestionCard';
import { SuggestionDetail } from './SuggestionDetail';
import s from './TourRequestUi.module.css';

const FILTERS: { value: BudgetFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'under', label: '≤ ngân sách' },
  { value: 'over', label: '> ngân sách' },
  { value: 'unknown', label: 'Chưa so được' },
];
const SORTS: { value: SuggestionSort; label: string }[] = [
  { value: 'score', label: 'Giống nhất' },
  { value: 'price-asc', label: 'Giá thấp → cao' },
  { value: 'price-desc', label: 'Giá cao → thấp' },
];

/**
 * Đổi bố cục qua View Transitions API: trình duyệt chụp vị trí cũ/mới của từng thẻ (`view-transition-name`)
 * rồi nội suy — thẻ co lại và trượt sang cột trái, khung chi tiết trượt vào từ phải. Trình duyệt chưa hỗ trợ
 * hoặc người dùng tắt chuyển động → đổi ngay, không animation.
 */
function withTransition(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!doc.startViewTransition || reduce) return update();
  doc.startViewTransition(() => flushSync(update));
}

const STEPS = ['Đang tìm chuyến giống…', 'Đang tính giá theo bảng giá…', 'Đang viết lý do gợi ý…'] as const;

/**
 * "Chuyến gợi ý" (UC-AI-01, spec BE-AIR §10): 3 tour gần yêu cầu nhất, mỗi thẻ có điểm, giá/khách ước tính so
 * ngân sách, lý do và khác biệt. "Tạo báo giá từ chương trình này" mở form báo giá của tour với dữ liệu yêu cầu điền sẵn.
 */
export function TourRequestSuggestions({
  request: r,
  canWrite,
  onDraft,
}: {
  request: TourRequest;
  canWrite: boolean;
  /** Gửi yêu cầu dựng nháp lên panel nháp duy nhất của trang (không hiện nháp trong thẻ). */
  onDraft?: (target: Omit<DraftTarget, 'nonce'>) => void;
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
  // COMPOSE chỉ sau khi đã có kết quả gợi ý (biết điểm top 1), xem BE-AIT §9.1.
  const compose = canCompose(
    itineraryOf(r.extraction).length > 0,
    r.areaIds.length > 0,
    suggest.data || candidates.length ? candidates.map((c) => c.score) : null,
  );
  const markup = segments.data?.find((g) => Number(g.id) === r.marketSegmentId)?.markupMinPct ?? null;
  const [filter, setFilter] = useState<BudgetFilter>('all');
  const [sort, setSort] = useState<SuggestionSort>('score');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const counts = countBySide(candidates);
  const shown = arrangeSuggestions(candidates, filter, sort);
  const selected = shown.find((c) => c.tourId === selectedId) ?? null;
  const budgetLabel =
    r.budgetPerPerson !== null ? `${formatNumber(r.budgetPerPerson, 2)} ${r.budgetCurrency ?? 'USD'}` : null;
  const select = (id: number | null) => withTransition(() => setSelectedId(id));
  useEffect(() => {
    if (selectedId === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && select(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId]);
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
              : 'Trợ lý tìm 3 chương trình mẫu / chương trình đã chốt giống yêu cầu nhất và ước tính giá mỗi khách.'}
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
        <Banner
          variant="info"
          title="Chưa có chương trình phù hợp"
          detail={result?.excluded.note ?? undefined}
        />
      )}
      {canWrite && compose && onDraft && (
        <div className={s.toolbar}>
          <span className={s.subtle}>
            Chưa có chuyến đủ giống. Trợ lý có thể ghép từng ngày theo thứ tự tỉnh/thành của yêu cầu, tham
            khảo ngày mẫu trong thư viện.
          </span>
          <Button variant="outline" onClick={() => onDraft({ compose: true })}>
            Ghép lịch trình từ ngày mẫu
          </Button>
        </div>
      )}
      {candidates.length > 0 && (
        <div className={s.toolbar} role="group" aria-label="So giá với ngân sách">
          <span className={s.subtle}>
            Ngân sách / khách: <strong>{budgetLabel ?? 'chưa có'}</strong>
          </span>
          <div className={s.segmented}>
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                disabled={f.value !== 'all' && counts[f.value] === 0}
                onClick={() => withTransition(() => setFilter(f.value))}
              >
                {f.label} <span className={s.count}>{counts[f.value]}</span>
              </button>
            ))}
          </div>
          <label className={s.sortField}>
            <span className={s.subtle}>Sắp xếp</span>
            <select
              value={sort}
              onChange={(e) => {
                const v = e.target.value as SuggestionSort;
                withTransition(() => setSort(v));
              }}
            >
              {SORTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {candidates.length > 0 && shown.length === 0 && (
        <p className={s.subtle}>Không có chuyến nào ở nhóm này — chọn “Tất cả” để xem lại.</p>
      )}
      {shown.length > 0 && (
        <div className={s.browse} data-open={selected ? '' : undefined}>
          <div className={s.cards} role="list">
            {shown.map((c) => (
              <div role="listitem" key={c.tourId}>
                <SuggestionCard
                  c={c}
                  compact={!!selected}
                  selected={c.tourId === selectedId}
                  onSelect={() => select(c.tourId === selectedId ? null : c.tourId)}
                  action={
                    canWrite && (
                      <>
                        {(c.fixes?.length ?? 0) > 0 && onDraft && (
                          <Button variant="outline" onClick={() => onDraft({ baseTourId: c.tourId })}>
                            Xem bản đã chỉnh
                          </Button>
                        )}
                        <Button onClick={() => openQuote(c.tourId)}>Tạo báo giá từ tour này →</Button>
                      </>
                    )
                  }
                />
              </div>
            ))}
          </div>
          {selected && (
            <SuggestionDetail
              key={selected.tourId}
              c={selected}
              budgetLabel={budgetLabel}
              onClose={() => select(null)}
              action={
                canWrite && (
                  <Button onClick={() => openQuote(selected.tourId)}>
                    Tạo báo giá từ chương trình này →
                  </Button>
                )
              }
            />
          )}
        </div>
      )}
    </section>
  );
}
