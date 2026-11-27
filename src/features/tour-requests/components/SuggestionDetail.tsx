import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { ExternalLink, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTour } from '@/features/tours/hooks/use-tours';
import { TourQuotationList } from '@/features/tours/components/TourQuotationList';
import { SERVICE_CATEGORIES } from '@/features/tours/services/tours.types';
import { mealNote } from '@/features/tours/utils/meals';
import { unitLabel } from '@/features/tours/utils/tour-items';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';
import { SCORE_PART_LABEL, SCORE_PART_WEIGHT } from '../utils/tour-request-ai';
import type { ScorePart } from '../services/tour-request-ai.types';
import { money } from '../utils/suggestion-budget';
import { BudgetFit } from './SuggestionCard';
import s from './TourRequestUi.module.css';

const PARTS = Object.keys(SCORE_PART_LABEL) as ScorePart[];

/**
 * Khung chi tiết bên phải của chế độ danh sách – chi tiết: lịch trình từng ngày của tour gợi ý (đọc tour thật),
 * giá/khách so ngân sách, các phần điểm, lý do/khác biệt và báo giá đã lập từ tour — để saler xem chuyến đó
 * đã diễn ra thế nào trước khi lập báo giá.
 */
export function SuggestionDetail({
  c,
  budgetLabel,
  onClose,
  action,
}: {
  c: SuggestionCandidate;
  budgetLabel: string | null;
  onClose: () => void;
  action?: React.ReactNode;
}) {
  const tour = useTour(String(c.tourId));
  const { can } = usePermissions();
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Chuyển tiêu điểm vào khung chi tiết mỗi khi đổi chuyến (bàn phím / trình đọc màn hình theo kịp).
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [c.tourId]);
  const days = tour.data?.days ?? [];
  return (
    <section className={s.detail} aria-labelledby="suggestion-detail-title">
      <header className={s.detailHead}>
        <div>
          <p className={s.subtle}>
            Gợi ý #{c.rank} ·{' '}
            <Badge variant="outline">{c.kind === 'TEMPLATE' ? 'Tour mẫu' : 'Từ chương trình đã chốt'}</Badge>
            {c.confirmedCount > 0 && ` · đã chốt ${c.confirmedCount} lần`}
          </p>
          <h3 id="suggestion-detail-title" ref={headingRef} tabIndex={-1} className={s.detailTitle}>
            {c.name}
          </h3>
          {tour.data && (
            <p className={s.subtle}>
              {tour.data.code} · {tour.data.durationDays} ngày {Math.max(tour.data.durationDays - 1, 0)} đêm ·
              người tạo {tour.data.createdByName}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Đóng chi tiết (Esc)"
          title="Đóng (Esc)"
        >
          <X aria-hidden />
        </Button>
      </header>

      <div className={s.detailStats}>
        <div>
          <span className={s.subtle}>Giá / khách ước tính</span>
          <strong>
            {c.estimate
              ? `${c.estimate.missingPriceCount > 0 ? 'Từ ' : ''}${money(c.estimate.pricePerPerson, c.estimate.currency)}`
              : '—'}
          </strong>
        </div>
        <div>
          <span className={s.subtle}>Ngân sách / khách</span>
          <strong>{budgetLabel ?? '—'}</strong>
        </div>
        <div>
          <span className={s.subtle}>Điểm giống</span>
          <strong>{Math.round(c.score * 100)}/100</strong>
        </div>
      </div>
      {c.estimate ? (
        <BudgetFit e={c.estimate} />
      ) : (
        <p className={s.subtle}>Chưa ước tính được giá{c.estimateError ? `: ${c.estimateError}` : ''}.</p>
      )}

      <ul className={s.bars} aria-label="Các phần điểm">
        {PARTS.map((p) => (
          <li key={p} title={`Trọng số ${Math.round(SCORE_PART_WEIGHT[p] * 100)}%`}>
            <span>{SCORE_PART_LABEL[p]}</span>
            <progress
              className={s.bar}
              max={100}
              value={Math.round((c.scoreParts[p] ?? 0) * 100)}
              aria-hidden
            />
            <span className={s.subtle}>{Math.round((c.scoreParts[p] ?? 0) * 100)}%</span>
          </li>
        ))}
      </ul>

      {c.reason && <p>{c.reason}</p>}
      {c.differences.length > 0 && (
        <div>
          <h4 className={s.detailSub}>Khác biệt so với yêu cầu</h4>
          <ul className={s.diffs}>
            {c.differences.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h4 className={s.detailSub}>Lịch trình đã chạy</h4>
        {tour.isPending ? (
          <p role="status" className={s.subtle}>
            Đang tải lịch trình…
          </p>
        ) : tour.error ? (
          <p className={s.bad}>Không tải được lịch trình tour này.</p>
        ) : (
          <ol className={s.days}>
            {days.map((d) => {
              const area = d.areaNames?.length ? d.areaNames.join(', ') : d.areaName;
              return (
                <li key={d.id}>
                  <span className={s.dayNo} aria-hidden>
                    {d.dayNumber}
                  </span>
                  <div className={s.dayBody}>
                    <p className={s.dayTitle}>
                      <span className="sr-only">Ngày {d.dayNumber}: </span>
                      {d.title || 'Chưa có tiêu đề'}
                    </p>
                    {(area || d.nights > 0) && (
                      <p className={s.subtle}>
                        {area}
                        {area && d.nights > 0 && ' · '}
                        {d.nights > 0 && `nghỉ ${d.nights} đêm`}
                      </p>
                    )}
                    {d.description && <p className={s.dayDesc}>{d.description}</p>}
                    {d.items.length > 0 ? (
                      <ul className={s.dayItems}>
                        {d.items.map((i) => (
                          <li key={i.id}>
                            <span className={s.cat}>
                              {i.serviceCategory ? SERVICE_CATEGORIES[i.serviceCategory] : 'Khác'}
                            </span>
                            <span>
                              {i.description}
                              {mealNote(i.serviceCategory, i.meals) && (
                                <small className={s.subtle}> · {mealNote(i.serviceCategory, i.meals)}</small>
                              )}
                            </span>
                            <span className={s.subtle}>{i.unit ? `theo ${unitLabel(i.unit)}` : ''}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={s.subtle}>Chưa có dịch vụ.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {can('quotes.view') && <TourQuotationList tourId={String(c.tourId)} />}

      <footer className={s.detailActions}>
        <Button variant="outline" asChild>
          <Link to={`/tours/${c.tourId}`} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden /> Mở trang tour
          </Link>
        </Button>
        {action}
      </footer>
    </section>
  );
}
