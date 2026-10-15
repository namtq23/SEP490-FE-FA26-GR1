import { Info, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatAmount } from '@/lib/format';
import type { Currency } from '@/types/common';
import type { SigmaSummary } from '../utils/sheet-progress';

export interface KeyHint {
  keys: string;
  label: string;
}

interface SigmaBarProps {
  progress: { filled: number; total: number };
  currency: Currency;
  /** Σ của vùng chọn (≥2 ô); null = không có vùng. */
  sigma: SigmaSummary | null;
  /** Mô tả ô đang chọn khi không có vùng. */
  activeLabel?: ReactNode;
  /** Thông tin phụ (vd "1 ô lệch", "Đã gắn 1 ô để trả về"). */
  extra?: ReactNode;
  hints: KeyHint[];
  locked?: boolean;
}

/** Thanh Σ ở đáy lưới: tiến độ x/y, Σ/min/max vùng chọn, gợi ý phím (DESIGN › sigma-bar). */
export function SigmaBar({ progress, currency, sigma, activeLabel, extra, hints, locked }: SigmaBarProps) {
  const Icon = locked ? Lock : Info;
  return (
    <div className="sigma-bar shrink-0 overflow-x-auto">
      <div className="flex min-w-0 flex-1 items-center gap-4 whitespace-nowrap" aria-live="polite">
        <span className="inline-flex items-center gap-1.5">
          <Icon aria-hidden className="size-3.5" />
          Đã nhập {progress.filled}/{progress.total} ô
        </span>
        {extra}
        {sigma ? (
          <>
            <span>Vùng chọn {sigma.count} ô</span>
            <span className="font-semibold text-primary-ink">Σ {formatAmount(sigma.sum, currency)}</span>
            {sigma.min !== null && <span>min {formatAmount(sigma.min, currency)}</span>}
            {sigma.max !== null && <span>max {formatAmount(sigma.max, currency)}</span>}
          </>
        ) : (
          activeLabel && <span className="truncate">{activeLabel}</span>
        )}
      </div>
      <ul className="hidden shrink-0 items-center gap-3 xl:flex" aria-label="Phím tắt">
        {hints.map((h) => (
          <li key={h.keys} className="inline-flex items-center gap-1">
            <kbd className="kbd">{h.keys}</kbd>
            <span>{h.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
