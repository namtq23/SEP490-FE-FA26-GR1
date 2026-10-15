import { cn } from '@/lib/utils';
import { statusIcon, statusMeta, type StatusEntity, type StatusOf } from './status-map';

interface StatusStampProps<E extends StatusEntity> {
  entity: E;
  status: StatusOf<E>;
  className?: string;
}

/** Con dấu trạng thái (status-stamp): chữ hoa, viền 1,5px, nền trong suốt — cạnh mã chứng từ ở PageHeader. */
export function StatusStamp<E extends StatusEntity>({ entity, status, className }: StatusStampProps<E>) {
  const meta = statusMeta(entity, status);
  const Icon = statusIcon(meta);
  return (
    <span className={cn('status-stamp', className)} data-variant={meta.variant}>
      <Icon aria-hidden className="size-3" strokeWidth={2} />
      {meta.label}
    </span>
  );
}
