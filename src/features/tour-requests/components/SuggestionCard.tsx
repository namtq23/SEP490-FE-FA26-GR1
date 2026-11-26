import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { formatMoney, formatNumber } from '@/lib/format';
import type { Currency } from '@/types/common';
import type { ScorePart, SuggestionCandidate, SuggestionEstimate } from '../services/tour-request-ai.types';
import { SCORE_PART_LABEL, SCORE_PART_WEIGHT } from '../utils/tour-request-ai';
import s from './TourRequestUi.module.css';

const PARTS = Object.keys(SCORE_PART_LABEL) as ScorePart[];

const money = (value: number, currency: string) =>
  currency === 'USD' || currency === 'VND'
    ? formatMoney(value, currency as Currency)
    : `${formatNumber(value, 2)} ${currency}`;

function BudgetFit({ e }: { e: SuggestionEstimate }) {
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

/** Thẻ một chuyến gợi ý: điểm và các phần điểm (BE tính), giá/khách do engine giá, lý do/khác biệt do trợ lý viết. */
export function SuggestionCard({ c, action }: { c: SuggestionCandidate; action?: React.ReactNode }) {
  return (
    <article className={s.card} aria-label={`Gợi ý ${c.rank}: ${c.name}`}>
      <header className={s.cardHead}>
        <span className={s.rank}>#{c.rank}</span>
        <div>
          <Link to={`/tours/${c.tourId}`} className={s.cardTitle}>
            {c.name}
          </Link>
          <p className={s.subtle}>
            <Badge variant="outline">{c.kind === 'TEMPLATE' ? 'Lịch trình mẫu' : 'Từ chương trình đã chốt'}</Badge>
            {c.confirmedCount > 0 && ` · đã chốt ${c.confirmedCount} lần`}
          </p>
        </div>
        <strong className={s.score} title="Điểm giống yêu cầu (0–100)">
          {Math.round(c.score * 100)}
        </strong>
      </header>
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
          <p className={s.subtle}>Chưa ước tính được giá{c.estimateError ? `: ${c.estimateError}` : ''}.</p>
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
      {action && <div className={s.actions}>{action}</div>}
    </article>
  );
}
