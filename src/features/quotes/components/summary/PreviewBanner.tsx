import { Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QuotationTotals } from '../../utils/pricing.types';
import { signedUsd } from '../swap/swap-format';

interface PreviewBannerProps {
  label: string;
  base: QuotationTotals;
  next: QuotationTotals;
}

/** Đầu panel tổng khi đang rê/focus một lựa chọn "Đổi": số bên dưới là số SAU đổi, chưa áp. */
export function PreviewBanner({ label, base, next }: PreviewBannerProps) {
  const dCost = next.totalCostUsd - base.totalCostUsd;
  const dPax = next.pricePerPaxUsd - base.pricePerPaxUsd;
  const tone = (v: number) => (v > 0.005 ? 'text-gold-ink' : v < -0.005 ? 'text-success' : 'text-ink-3');
  return (
    <div className="banner" data-variant="info" data-compact="" role="status">
      <Eye aria-hidden className="banner__icon size-4 shrink-0" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-caption font-semibold">Xem trước — chưa áp</p>
        <p className="truncate text-caption" title={label}>
          {label}
        </p>
        <p className="text-caption">
          Δ vốn <span className={cn('num font-semibold', tone(dCost))}>{signedUsd(dCost)}</span> · Δ giá/pax{' '}
          <span className={cn('num font-semibold', tone(dPax))}>{signedUsd(dPax)}</span> US$
        </p>
      </div>
    </div>
  );
}
