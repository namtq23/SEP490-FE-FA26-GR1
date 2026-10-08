import { cn } from '@/lib/utils';

interface BrandMarkProps {
  /** Ẩn chữ "BBK Travel" (sidebar thu gọn). */
  compact?: boolean;
  className?: string;
}

/** Logo "BBK Travel": chữ serif trong khung nhũ vàng mảnh. */
export function BrandMark({ compact, className }: BrandMarkProps) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="brand-mark" aria-hidden>
        BBK
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-serif text-section text-ink">BBK Travel</span>
          <span className="block text-label text-ink-3 uppercase">ERP báo giá tour</span>
        </span>
      )}
    </span>
  );
}
