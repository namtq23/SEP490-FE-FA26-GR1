import { Badge } from '@/components/ui/badge';
import type { Quotation, QuotationApprovalStatus } from '../../services/quotation.types';

const META: Partial<
  Record<QuotationApprovalStatus, { label: string; variant: 'gold' | 'success' | 'danger' }>
> = {
  PENDING: { label: 'Chờ duyệt', variant: 'gold' },
  APPROVED: { label: 'Đã duyệt', variant: 'success' },
  REJECTED: { label: 'Bị trả về', variant: 'danger' },
};

/** Trạng thái duyệt của bản nháp (Sale cần Quản lý duyệt trước khi gửi). Bản đã gửi không hiện. */
export function ApprovalBadge({ quote }: { quote: Pick<Quotation, 'status' | 'approvalStatus'> }) {
  if (quote.status !== 'draft') return null;
  const meta = quote.approvalStatus ? META[quote.approvalStatus] : undefined;
  if (!meta) return null;
  return (
    <Badge variant={meta.variant} className="block w-fit">
      {meta.label}
    </Badge>
  );
}
