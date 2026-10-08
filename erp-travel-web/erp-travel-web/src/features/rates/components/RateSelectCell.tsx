import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { RateEntry } from '../services/rate.types';
import type { RateColumnContext } from './rate-columns';

/** Ô chọn dòng Kho giá: đủ giới hạn thì ô chưa chọn vô hiệu, tooltip "So sánh tối đa n mục". */
export function RateSelectCell({ entry, ctx }: { entry: RateEntry; ctx: RateColumnContext }) {
  const checked = ctx.selected.includes(ctx.selectBy === 'item' ? entry.serviceItemId : entry.cellId);
  const full = ctx.max !== undefined && !checked && ctx.selected.length >= ctx.max;
  const box = (
    <Checkbox
      aria-label={`Chọn ${entry.supplierName} · ${entry.serviceName}`}
      checked={checked}
      disabled={full}
      onCheckedChange={() => ctx.onToggle(entry)}
    />
  );
  if (!full) return box;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex">
          {box}
        </span>
      </TooltipTrigger>
      <TooltipContent>So sánh tối đa {ctx.max} mục</TooltipContent>
    </Tooltip>
  );
}
