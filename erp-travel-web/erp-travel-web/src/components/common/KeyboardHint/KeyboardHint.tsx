import { Fragment } from 'react';
import { cn } from '@/lib/utils';

interface KeyboardHintProps {
  /** Các phím của tổ hợp, vd ['⌘', 'K'] hoặc ['g', 'h'] (chuỗi). */
  keys: string[];
  /** 'combo' = nhấn cùng lúc (⌘ K); 'sequence' = lần lượt (g rồi h); 'any' = một trong các phím ([ / ]). */
  mode?: 'combo' | 'sequence' | 'any';
  className?: string;
}

/** Gợi ý phím tắt (mono trong khung rounded.sm). */
export function KeyboardHint({ keys, mode = 'combo', className }: KeyboardHintProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={keys.join(mode === 'combo' ? '+' : mode === 'any' ? ' hoặc ' : ' rồi ')}
    >
      {keys.map((k, i) => (
        <Fragment key={`${k}-${i}`}>
          {mode === 'sequence' && i > 0 && <span className="px-0.5 text-caption text-ink-3">rồi</span>}
          {mode === 'any' && i > 0 && <span className="px-0.5 text-caption text-ink-3">/</span>}
          <kbd className="kbd">{k}</kbd>
        </Fragment>
      ))}
    </span>
  );
}
