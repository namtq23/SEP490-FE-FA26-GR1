import { Copy } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { formatDate, formatDateTime } from '@/lib/format';
import { SHARED_REJECT_LABELS, type SharedRule } from '../../services/rule.types';

interface SharedRuleBannerProps {
  rule: SharedRule;
  userName: (id: string) => string;
  isActiveFloor: boolean;
  /** Quản lý: "Nhân bản thành nháp mới" khi bị từ chối. */
  onDuplicate?: () => void;
  duplicating?: boolean;
}

/** Banner trạng thái quy tắc dùng chung: Nháp · Chờ Tổng quản duyệt · Đã duyệt (hiệu lực) · Từ chối (lý do, ai, lúc). */
export function SharedRuleBanner({
  rule,
  userName,
  isActiveFloor,
  onDuplicate,
  duplicating,
}: SharedRuleBannerProps) {
  const validity = `${formatDate(rule.validFrom)} – ${formatDate(rule.validTo)}`;
  switch (rule.status) {
    case 'draft':
      return (
        <Banner
          variant="info"
          title="Nháp — chưa áp cho báo giá nào"
          detail="Người đề xuất sửa được; gửi Tổng quản duyệt để áp cho mọi báo giá."
        />
      );
    case 'pending':
      return (
        <Banner
          variant="warning"
          title="Chờ Tổng quản duyệt — duyệt xong sẽ áp cho mọi báo giá"
          detail={
            rule.proposedAt ? `Gửi ${formatDateTime(rule.proposedAt)} · khoá sửa trong lúc chờ` : undefined
          }
        />
      );
    case 'approved':
      return (
        <Banner
          variant="success"
          title={`Đã duyệt — hiệu lực ${validity}`}
          detail={[
            rule.decidedBy && rule.decidedAt
              ? `${userName(rule.decidedBy)}, ${formatDateTime(rule.decidedAt)}`
              : null,
            isActiveFloor ? 'Đang chi phối cảnh báo lãi gộp của mọi báo giá' : null,
            rule.approvalNote,
          ]
            .filter(Boolean)
            .join(' · ')}
        />
      );
    case 'rejected':
      return (
        <Banner
          variant="danger"
          title={rule.rejectCategory ? `Từ chối: ${SHARED_REJECT_LABELS[rule.rejectCategory]}` : 'Từ chối'}
          detail={[
            rule.rejectReason,
            rule.decidedBy && rule.decidedAt
              ? `${userName(rule.decidedBy)}, ${formatDateTime(rule.decidedAt)}`
              : null,
          ]
            .filter(Boolean)
            .join(' — ')}
          action={
            onDuplicate && (
              <Button variant="outline" size="sm" onClick={onDuplicate} disabled={duplicating}>
                <Copy aria-hidden /> Nhân bản thành nháp mới
              </Button>
            )
          }
        />
      );
  }
}
