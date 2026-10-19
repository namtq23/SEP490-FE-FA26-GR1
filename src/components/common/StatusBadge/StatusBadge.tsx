import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { statusIcon, statusMeta, type StatusEntity, type StatusOf } from './status-map';

interface StatusBadgeProps<E extends StatusEntity> {
  entity: E;
  status: StatusOf<E>;
  /** Phần đuôi sau nhãn, vd "· còn 24 ngày". */
  suffix?: string;
  className?: string;
}

/** Nhãn trạng thái dạng badge nền wash, icon 12px + chữ. Đầu vào (đối tượng, trạng thái). */
export function StatusBadge<E extends StatusEntity>({
  entity,
  status,
  suffix,
  className,
}: StatusBadgeProps<E>) {
  const meta = statusMeta(entity, status);
  const Icon = statusIcon(meta);
  return (
    <Badge variant={meta.variant} className={cn('gap-1', className)}>
      <Icon aria-hidden strokeWidth={1.75} />
      <span>
        {meta.label}
        {suffix ? ` ${suffix}` : ''}
      </span>
    </Badge>
  );
}
