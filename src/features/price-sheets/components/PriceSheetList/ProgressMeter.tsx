import { clsx } from 'clsx';

/** Tiến độ x/y ô + thanh (thẻ <progress> tô theo token, không inline style). Muted cho bảng trả về / hết hiệu lực. */
export function ProgressMeter({ filled, total, muted }: { filled: number; total: number; muted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="w-12 text-table text-ink-2 tabular-nums">
        {filled}/{total}
      </span>
      <progress
        value={filled}
        max={Math.max(total, 1)}
        aria-label={`Đã nhập ${filled}/${total} ô`}
        className={clsx(
          'h-1 w-16 appearance-none overflow-hidden rounded-full bg-sheet-2',
          '[&::-webkit-progress-bar]:bg-sheet-2 [&::-webkit-progress-value]:rounded-full',
          muted
            ? '[&::-moz-progress-bar]:bg-ink-3 [&::-webkit-progress-value]:bg-ink-3'
            : '[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-value]:bg-primary',
        )}
      />
    </span>
  );
}
