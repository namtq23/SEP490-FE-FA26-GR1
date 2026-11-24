import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { statusMeta } from '@/components/common/StatusBadge';
import type { FulfilmentStage } from '../../services/quotation.types';
import { STAGE_ORDER } from '../../utils/fulfilment-stage';
import { StageChecklist } from './StageChecklist';

/** UC-D01: tiến trình bước vận hành sau xác nhận, hiển thị trên trang chi tiết báo giá Đã xác nhận. */
export function StageProgress({ stage }: { stage: FulfilmentStage }) {
  const current = STAGE_ORDER.indexOf(stage);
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
      <StageChecklist stage={stage} />
    </div>
  );
}
