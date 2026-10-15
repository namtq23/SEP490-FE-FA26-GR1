import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { ServiceType } from '@/types/common';
import { SERVICE_TYPE_ICONS } from './service-type-icons';

/** Icon + nhãn loại dịch vụ. */
export function SupplierTypeLabel({ type, className }: { type: ServiceType; className?: string }) {
  const Icon = SERVICE_TYPE_ICONS[type];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-ink-2', className)}>
      <Icon aria-hidden className="size-3.5 text-ink-3" strokeWidth={1.5} />
      {SERVICE_TYPE_LABELS[type]}
    </span>
  );
}
