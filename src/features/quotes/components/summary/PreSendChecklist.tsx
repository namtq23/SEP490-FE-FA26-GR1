import { Check, ChevronRight, CircleAlert, CircleCheck, Clock, TriangleAlert, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Id } from '@/types/common';
import type { Quotation } from '../../services/quotation.types';
import type { QuotationCalculation, QuoteWarning } from '../../utils/pricing.types';
import { formatPercent } from '@/lib/format';
import { formatMarginPct } from '../../utils/margin-format';
import { itemNames } from '../itinerary/item-meta';
import { AppliedRuleList } from './AppliedRuleList';

interface PreSendChecklistProps {
  quote: Quotation;
  calculation: QuotationCalculation;
  ruleNames: Map<Id, string>;
  floorPct: number | null;
  editable: boolean;
  onToggleRule: (ruleId: Id, enabled: boolean, name: string) => void;
  onJump: (warning: QuoteWarning) => void;
}

const SECTION = 'font-sans text-caption font-semibold text-ink-2';

/**
 * "Kiểm tra trước khi gửi": lý do chặn gửi · quy tắc đã áp (checkbox, bỏ áp cần lý do) · cảnh báo bấm được
 * (cuộn tới và tô dòng gây ra) · các mục đạt.
 */
export function PreSendChecklist({
  quote,
  calculation,
  ruleNames,
  floorPct,
  editable,
  onToggleRule,
  onJump,
}: PreSendChecklistProps) {
  const { blockers, warnings } = calculation;
  const repo = quote.items.filter((i) => i.source === 'repository').length;
  const bareNights = warnings.some((w) => w.code === 'night_without_hotel');
  const pending = blockers.length + warnings.length;
  const total = quote.items.length;

  // Câu dưới sàn tự định dạng % để không hiện "12,0% — dưới sàn 12%" khi thực tế 11,96%.
  const titleOf = (w: QuoteWarning): string =>
    w.code === 'margin_below_floor' && floorPct !== null
      ? `Lãi gộp ${formatMarginPct(calculation.totals.marginPct, floorPct)} — dưới sàn ${formatPercent(floorPct, 0)}`
      : w.message;
  const detailOf = (w: QuoteWarning): string | undefined => {
    if (w.code === 'margin_below_floor') return w.detail;
    const item = w.itemId ? quote.items.find((i) => i.id === w.itemId) : undefined;
    return item ? `${itemNames(item).primary} · Ngày ${item.dayNo}` : w.detail;
  };

  return (
    <section aria-labelledby="checklist-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 id="checklist-title" className="font-sans text-label tracking-[0.06em] text-ink-3 uppercase">
          Kiểm tra trước khi gửi
        </h3>
        {!editable ? null : pending > 0 ? (
          <Badge variant="gold">
            <Clock aria-hidden /> {pending} cần xử lý
          </Badge>
        ) : (
          <Badge variant="success">
            <Check aria-hidden /> Sẵn sàng gửi
          </Badge>
        )}
      </div>

      {editable && blockers.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className={SECTION}>Chưa ghi nhận gửi được</p>
          <ul className="flex flex-col gap-1">
            {blockers.map((b) => (
              <li
                key={b.code}
                className="flex items-start gap-1.5 rounded-sm bg-danger-wash px-2 py-1.5 text-caption text-danger"
              >
                <X aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {b.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <AppliedRuleList
        quote={quote}
        calculation={calculation}
        ruleNames={ruleNames}
        editable={editable}
        onToggle={onToggleRule}
      />

      {warnings.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className={SECTION}>Cảnh báo</p>
          <ul className="flex flex-col gap-1.5">
            {warnings.map((w, i) => (
              <li key={`${w.code}-${w.itemId ?? i}`}>
                <button
                  type="button"
                  className="banner w-full text-left hover:brightness-[0.98]"
                  data-variant="warning"
                  data-compact=""
                  onClick={() => onJump(w)}
                >
                  <TriangleAlert aria-hidden className="banner__icon size-4 shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-caption font-semibold">{titleOf(w)}</span>
                    {detailOf(w) && <span className="block truncate text-caption">{detailOf(w)}</span>}
                  </span>
                  <ChevronRight aria-hidden className="size-4 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="flex flex-col gap-1 text-caption text-ink-2">
        <li className="flex items-center gap-1.5">
          {repo === total ? (
            <CircleCheck aria-hidden className="size-3.5 text-success" />
          ) : (
            <CircleAlert aria-hidden className="size-3.5 text-gold" />
          )}
          {repo}/{total} dịch vụ lấy từ giá đã duyệt
        </li>
        <li className="flex items-center gap-1.5">
          {calculation.validOptionCount >= 2 ? (
            <CircleCheck aria-hidden className="size-3.5 text-success" />
          ) : (
            <X aria-hidden className="size-3.5 text-danger" />
          )}
          {calculation.validOptionCount} phương án tour hợp lệ (khác nhau, đủ KS{' '}
          {bareNights ? 'các đêm đã có lưu trú' : 'mọi đêm'})
        </li>
      </ul>
    </section>
  );
}
