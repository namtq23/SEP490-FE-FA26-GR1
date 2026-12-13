import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Quotation } from '../../services/quotation.types';
import { APPROVAL_BADGE } from '../../utils/approval-badge';

/** Trạng thái duyệt của bản nháp (Sale cần Trưởng BP Thị trường duyệt trước khi gửi). Bản đã gửi không hiện. */
export function ApprovalBadge({
  quote,
  className,
}: {
  quote: Pick<Quotation, 'status' | 'approvalStatus'>;
  className?: string;
}) {
  if (quote.status !== 'draft') return null;
  const meta = quote.approvalStatus ? APPROVAL_BADGE[quote.approvalStatus] : undefined;
  if (!meta) return null;
  return (
    <Badge variant={meta.variant} className={cn('block w-fit', className)}>
      {meta.label}
    </Badge>
  );
}
