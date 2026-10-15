import { ArrowLeftRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { QuotationItem } from '../../services/quotation.types';
import { itemNames } from '../itinerary/item-meta';
import { useSwapContext } from './swap-context';
import { SwapPanel } from './SwapPanel';

/** Nút "Đổi" trên dòng lịch trình (CAP-21) — popover so sánh lựa chọn tại chỗ, không rời trang. */
export function SwapPopover({ item, className }: { item: QuotationItem; className?: string }) {
  const swap = useSwapContext();
  const [open, setOpen] = useState(false);
  if (!swap) return null;
  const change = (next: boolean) => {
    setOpen(next);
    if (!next) swap.setPreview(null);
  };

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="xs"
          className={cn('shrink-0 text-ink-2', className)}
          aria-label={`Đổi lựa chọn ${itemNames(item).primary}`}
          data-open={open ? '' : undefined}
        >
          <ArrowLeftRight aria-hidden /> Đổi
        </Button>
      </PopoverTrigger>
      {/* Căn mép phải theo nút "Đổi" để popover nằm trên cột lịch trình, không che panel tổng (xem trước). */}
      <PopoverContent
        align="end"
        side="bottom"
        collisionPadding={12}
        className="flex max-h-(--radix-popover-content-available-height) w-[min(37rem,calc(100vw-2rem))] flex-col overflow-hidden border-rule-strong p-0"
      >
        {open && <SwapPanel item={item} swap={swap} onDone={() => change(false)} />}
      </PopoverContent>
    </Popover>
  );
}
