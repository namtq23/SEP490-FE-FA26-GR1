import { Users } from 'lucide-react';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { Quotation } from '../../services/quotation.types';
import { groupHref } from '../../utils/group-link';

/**
 * Báo giá chỉ đi tới Đã xác nhận; việc vận hành nằm ở đoàn. Hiện badge "Đoàn: …" dẫn sang trang đoàn.
 * `compact` dùng trong bảng/thẻ danh sách.
 */
export function GroupStatusLink({ quote, compact }: { quote: Quotation; compact?: boolean }) {
  if (!quote.groupId || !quote.groupStatus) return null;
  return (
    <Link
      to={groupHref(quote.groupId)}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1.5 rounded-md text-caption text-ink-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
      aria-label="Mở đoàn của báo giá này"
    >
      {!compact && <Users aria-hidden className="size-3.5" />}
      <span>Đoàn:</span>
      <StatusBadge entity="groupStatus" status={quote.groupStatus} />
    </Link>
  );
}
