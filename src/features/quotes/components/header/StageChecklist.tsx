import { Check, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { statusMeta } from '@/components/common/StatusBadge';
import type { FulfilmentStage } from '../../services/quotation.types';
import { NEXT_STAGE } from '../../utils/fulfilment-stage';

export interface StageConditionItem {
  id: string;
  label: string;
  met: boolean;
  hint?: string;
}

const DEFAULT_CONDITIONS: Partial<Record<FulfilmentStage, StageConditionItem[]>> = {
  PREPARING: [
    { id: 'roster', label: 'Danh sách đoàn khách', met: true, hint: 'Sẵn sàng (chờ nối UC-D02)' },
    { id: 'visa', label: 'Cập nhật visa theo đoàn', met: true, hint: 'Sẵn sàng (chờ nối UC-D03)' },
    { id: 'pdf', label: 'Xuất PDF cho HDV', met: true, hint: 'Sẵn sàng (chờ nối UC-D05)' },
  ],
  RUNNING: [
    { id: 'schedule', label: 'Hoàn thành lịch trình tour', met: true },
  ],
  AWAITING_FEEDBACK: [
    { id: 'feedback', label: 'Import feedback khách hàng', met: true, hint: 'Sẵn sàng (chờ nối UC-D06)' },
  ],
};

/** Hộp kiểm tra điều kiện chuyển bước vận hành (UC-D01). */
export function StageChecklist({
  stage,
  conditions,
}: {
  stage: FulfilmentStage;
  conditions?: StageConditionItem[];
}) {
  const next = NEXT_STAGE[stage];
  if (!next) return null;

  const items = conditions ?? DEFAULT_CONDITIONS[stage] ?? [];
  if (items.length === 0) return null;

  const nextLabel = statusMeta('quotationStage', next).label;

  return (
    <div className="mt-2 rounded-lg border border-rule bg-sheet px-3.5 py-2.5 text-caption">
      <div className="mb-1.5 font-semibold text-ink">
        Điều kiện chuyển sang “{nextLabel}”
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            {item.met ? (
              <Check aria-hidden className="size-3.5 shrink-0 text-success" />
            ) : (
              <CircleAlert aria-hidden className="size-3.5 shrink-0 text-danger" />
            )}
            <span className={cn(item.met ? 'text-ink-2' : 'font-medium text-danger')}>
              {item.label}
            </span>
            {item.hint && <span className="text-ink-3">· {item.hint}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
