import { Check, CloudOff, LoaderCircle } from 'lucide-react';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ISODateTime } from '@/types/common';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface SaveIndicatorProps {
  state: SaveState;
  savedAt?: ISODateTime;
  onRetry?: () => void;
  className?: string;
}

/** Chỉ báo tự lưu: "Đang lưu…" → "Đã lưu lúc 09:12"; lỗi → "Chưa lưu được — Thử lại". */
export function SaveIndicator({ state, savedAt, onRetry, className }: SaveIndicatorProps) {
  if (state === 'idle' && !savedAt) return null;
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 text-caption text-ink-3', className)}
      aria-live="polite"
    >
      {state === 'saving' && (
        <>
          <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> Đang lưu…
        </>
      )}
      {(state === 'saved' || (state === 'idle' && savedAt)) && savedAt && (
        <>
          <Check aria-hidden className="size-3.5 text-primary" /> Đã lưu lúc {formatTime(savedAt)}
        </>
      )}
      {state === 'error' && (
        <span className="inline-flex items-center gap-1.5 text-danger">
          <CloudOff aria-hidden className="size-3.5" /> Chưa lưu được —
          <button type="button" className="underline underline-offset-2" onClick={onRetry}>
            Thử lại
          </button>
        </span>
      )}
    </span>
  );
}
