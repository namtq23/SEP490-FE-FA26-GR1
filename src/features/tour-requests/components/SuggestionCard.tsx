import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, PanelRightOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ScorePart, SuggestionCandidate, SuggestionEstimate } from '../services/tour-request-ai.types';
import { SCORE_PART_LABEL, SCORE_PART_WEIGHT } from '../utils/tour-request-ai';
import { budgetSide, money, type BudgetSide } from '../utils/suggestion-budget';
import s from './TourRequestUi.module.css';
import { SuggestionMarket } from './SuggestionMarket';

const PARTS = Object.keys(SCORE_PART_LABEL) as ScorePart[];

export function BudgetFit({ e }: { e: SuggestionEstimate }) {
  if (e.withinBudget === null || e.budgetGap === null)
    return (
      <span className={s.subtle}>
        {e.budgetGap !== null && e.missingPriceCount > 0
          ? 'Chưa kết luận ngân sách: còn dòng thiếu giá'
          : 'Chưa so ngân sách (chưa có ngân sách hoặc khác tiền tệ)'}
      </span>
    );
  const gap = money(Math.abs(e.budgetGap), e.currency);
  if (e.withinBudget)
    return (
      <span className={s.good}>
        Vừa ngân sách{e.budgetGap < 0 ? ` · thấp hơn ${gap}` : e.budgetGap > 0 ? ` · cao hơn ${gap}` : ''}
      </span>
    );
  return (
    <span className={s.bad}>{e.budgetGap > 0 ? `Vượt ngân sách ${gap}` : `Thấp hơn ngân sách ${gap}`}</span>
  );
}

const SIDE_TAG: Record<BudgetSide, string | null> = {
  under: '≤ ngân sách',
  over: '> ngân sách',
  unknown: null,
};

/**
 * Thẻ một chuyến gợi ý: điểm và các phần điểm (BE tính), giá/khách do engine giá, lý do/khác biệt do trợ lý viết.
 * `compact` = thẻ ở cột trái khi đang mở chi tiết: chỉ giữ tên, điểm, giá và phía ngân sách.
 */
export function SuggestionCard({
  c,
  action,
  compact = false,
  selected = false,
  onSelect,
}: {
  c: SuggestionCandidate;
  action?: React.ReactNode;
  compact?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const side = budgetSide(c);
  // Phần điểm, thị trường, rủi ro/thế mạnh dài: thu gọn mặc định, bấm "Xem thêm" mới hiện.
  const [showWhy, setShowWhy] = useState(false);
  const whyId = useId();
  const weights = c.marketFit
    ? { area: 0.3, days: 0.15, stars: 0.1, market: 0.1, semantic: 0.2 }
    : SCORE_PART_WEIGHT;
  return (
    <article
      className={s.card}
      data-compact={compact || undefined}
      data-selected={selected || undefined}
      aria-label={`Gợi ý ${c.rank}: ${c.name}`}
      aria-current={selected || undefined}
      onClick={(e) => {
        // Bấm vào vùng trống của thẻ cũng mở chi tiết; link/nút bên trong giữ hành vi riêng.
        if (onSelect && !(e.target as HTMLElement).closest('a,button,summary,details')) onSelect();
      }}
    >
      <header className={s.cardHead}>
        <span className={s.rank}>#{c.rank}</span>
        <div>
          {onSelect ? (
            <button type="button" className={s.cardTitle} onClick={onSelect} aria-expanded={selected}>
              {c.name}
            </button>
          ) : (
            <Link to={`/tours/${c.tourId}`} className={s.cardTitle}>
              {c.name}
            </Link>
          )}
          <p className={s.subtle}>
            <Badge variant="outline">
              {c.kind === 'TEMPLATE' ? 'Chương trình mẫu' : 'Từ chương trình đã chốt'}
            </Badge>
            {c.confirmedCount > 0 && ` · đã chốt ${c.confirmedCount} lần`}
          </p>
        </div>
        <strong className={s.score} title="Điểm giống yêu cầu (0–100)">
          {Math.round(c.score * 100)}
        </strong>
      </header>
      {compact ? (
        <p className={s.compactPrice}>
          {c.estimate ? (
            <strong>
              {c.estimate.missingPriceCount > 0 && 'Từ '}
              {money(c.estimate.pricePerPerson, c.estimate.currency)}
            </strong>
          ) : (
            <span className={s.subtle}>Chưa có giá</span>
          )}
          {SIDE_TAG[side] && <span className={side === 'under' ? s.good : s.bad}>{SIDE_TAG[side]}</span>}
        </p>
      ) : (
        <>
          <div className={s.price}>
            {c.estimate ? (
              <>
                <p>
                  {c.estimate.missingPriceCount > 0 && 'Từ '}
                  <strong>{money(c.estimate.pricePerPerson, c.estimate.currency)}</strong> / khách ước tính
                  {c.estimate.paying !== null &&
                    ` · ${c.estimate.paying} khách trả tiền${c.estimate.foc ? ` + ${c.estimate.foc} FOC` : ''}`}
                </p>
                <BudgetFit e={c.estimate} />
                {c.estimate.missingPriceCount > 0 && (
                  <p className={s.bad}>
                    Thiếu giá {c.estimate.missingPriceCount} dòng trong bảng giá — giá thực tế sẽ cao hơn.
                  </p>
                )}
              </>
            ) : (
              <p className={s.subtle}>
                Chưa ước tính được giá{c.estimateError ? `: ${c.estimateError}` : ''}.
              </p>
            )}
          </div>
          {c.reason ? (
            <p>{c.reason}</p>
          ) : (
            <p className={s.subtle}>Trợ lý chưa viết lý do lần này; điểm và giá vẫn chính xác.</p>
          )}
          {c.differences.length > 0 && (
            <ul className={s.diffs} aria-label="Khác biệt cần chỉnh">
              {c.differences.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}
          <Button
            variant="link"
            size="sm"
            className="self-start"
            aria-expanded={showWhy}
            aria-controls={whyId}
            onClick={() => setShowWhy((v) => !v)}
          >
            {showWhy ? 'Ẩn bớt' : 'Xem thêm điểm và phản hồi'}
            <ChevronDown aria-hidden className={showWhy ? 'rotate-180' : undefined} />
          </Button>
          {showWhy && (
            <div id={whyId} className="flex flex-col gap-2">
              <ul className={s.bars} aria-label="Các phần điểm">
                {PARTS.map((p) => (
                  <li key={p} title={`Trọng số ${Math.round(weights[p] * 100)}%`}>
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
              {c.scoreParts.feedback !== undefined && (
                <p>Phản hồi khách: {Math.round(c.scoreParts.feedback * 100)}% (trọng số 15%)</p>
              )}
              <SuggestionMarket c={c} />
            </div>
          )}
          {(action || onSelect) && (
            <div className={s.actions}>
              {onSelect && (
                <Button variant="outline" onClick={onSelect}>
                  <PanelRightOpen aria-hidden /> Xem chi tiết
                </Button>
              )}
              {action}
            </div>
          )}
        </>
      )}
    </article>
  );
}
