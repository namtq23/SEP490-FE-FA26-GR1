import { CircleCheck, Info, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BannerVariant = 'info' | 'warning' | 'danger' | 'success';

const ICONS: Record<BannerVariant, LucideIcon> = {
  info: Info,
  warning: TriangleAlert,
  danger: OctagonAlert,
  success: CircleCheck,
};

interface BannerProps {
  variant: BannerVariant;
  /** Trạng thái + ai + khi nào, vd "Bị trả về: thiếu phụ thu phòng đơn (Ocean Suite) — Lê Minh, 14:20". */
  title: ReactNode;
  detail?: ReactNode;
  /** Một hành động (nút secondary) bên phải. */
  action?: ReactNode;
  /** Bản gọn (không vạch, padding 8px) cho cảnh báo trong panel tổng. */
  compact?: boolean;
  icon?: LucideIcon;
  className?: string;
}

/** Banner trạng thái (banner-info/warning/danger/success). Mỗi trang một banner; ưu tiên danger > warning > info > success. */
export function Banner({ variant, title, detail, action, compact, icon, className }: BannerProps) {
  const Icon = icon ?? ICONS[variant];
  return (
    <div
      className={cn('banner', className)}
      data-variant={variant}
      data-compact={compact ? '' : undefined}
      role={variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}
    >
      <Icon aria-hidden className="banner__icon size-4 shrink-0" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold">{title}</p>
        {detail && <p className="text-caption">{detail}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
