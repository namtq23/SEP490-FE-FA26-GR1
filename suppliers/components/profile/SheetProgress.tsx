import { cn } from '@/lib/utils';

/** Tiến độ x/y ô (thẻ <progress> tô theo token). Muted cho bảng hết hiệu lực. */
export function SheetProgress({ filled, total, muted }: { filled: number; total: number; muted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <progress
        value={filled}
        max={Math.max(total, 1)}
        aria-label={`Đã nhập ${filled}/${total} ô`}
        className={cn(
          'h-1 w-14 appearance-none overflow-hidden rounded-full bg-sheet-2 [&::-webkit-progress-bar]:bg-sheet-2',
          muted
            ? '[&::-moz-progress-bar]:bg-ink-3 [&::-webkit-progress-value]:bg-ink-3'
            : '[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-value]:bg-primary',
        )}
      />
      <span className="text-table text-ink-2 tabular-nums">
        {filled}/{total}
      </span>
    </span>
  );
}
