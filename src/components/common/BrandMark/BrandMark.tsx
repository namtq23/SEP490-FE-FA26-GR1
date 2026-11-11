import logoUrl from '@/assets/bbk-logo.png';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  /** Ẩn chữ "BBK Travel" (sidebar thu gọn). */
  compact?: boolean;
  className?: string;
}

/** Logo "BBK Travel": huy hiệu tròn BBK + tên đậm. */
export function BrandMark({ compact, className }: BrandMarkProps) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <img src={logoUrl} alt="" aria-hidden className="size-9 shrink-0 select-none" draggable={false} />
      {!compact && (
        <span className="leading-tight">
          <span className="block text-body font-bold tracking-[-0.01em] text-ink">BBK Travel</span>
          <span className="block text-caption text-ink-3">Báo giá tour</span>
        </span>
      )}
    </span>
  );
}
