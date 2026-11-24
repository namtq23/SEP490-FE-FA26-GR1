import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { statusMeta } from '@/components/common/StatusBadge';
import { useQuotationFeedback } from '../../hooks/use-quotation-feedback';
import type { Id } from '@/types/common';
import type { FulfilmentStage } from '../../services/quotation.types';
import { STAGE_ORDER } from '../../utils/fulfilment-stage';
import { StageChecklist, type StageConditionItem } from './StageChecklist';

/** UC-D01: tiến trình bước vận hành sau xác nhận, hiển thị trên trang chi tiết báo giá Đã xác nhận. */
export function StageProgress({ stage, quoteId }: { stage: FulfilmentStage; quoteId: Id }) {
  const current = STAGE_ORDER.indexOf(stage);
  const feedback = useQuotationFeedback(quoteId);
  const feedbackCount = feedback.data?.count ?? 0;
  const conditions: StageConditionItem[] | undefined =
    stage === 'AWAITING_FEEDBACK'
      ? [
          {
            id: 'feedback',
            label: 'Import feedback khách hàng',
            met: feedbackCount > 0,
            hint: feedbackCount > 0 ? `Đã có ${feedbackCount} phản hồi` : 'Chưa có phản hồi nào được nhập (UC-D06)',
          },
        ]
      : undefined;
  return (
    <div className="flex flex-col gap-1">
      <ol className="flex flex-wrap items-center gap-2 py-1" aria-label="Tiến trình vận hành">
        {STAGE_ORDER.map((s, i) => {
          const label = statusMeta('quotationStage', s).label;
          const done = i < current;
          const active = i === current;
          return (
            <li key={s} className="flex items-center gap-2">
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn('h-0.5 w-5 rounded-full', i <= current ? 'bg-success' : 'bg-border')}
                />
              )}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-body-sm font-semibold',
                  active && 'border-success bg-success text-white shadow-sm',
                  done && !active && 'border-success bg-success/15 text-success',
                  !done && !active && 'border-dashed border-ink-3/40 text-ink-2',
                )}
              >
                {done && <Check aria-hidden className="size-3.5" />}
                {label}
              </span>
            </li>
          );
        })}
      </ol>
      <StageChecklist stage={stage} conditions={conditions} />
    </div>
  );
}
