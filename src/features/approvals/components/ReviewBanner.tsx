import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { formatDateRange, formatDateTime } from '@/lib/format';
import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import { RETURN_REASON_LABELS } from '@/features/price-sheets/services/price-sheet.types';
import type { Review } from '../hooks/use-review';

/** Một banner cho Màn duyệt: trạng thái khác Chờ duyệt › ô lệch bất thường › ngoài bộ phận › không có ô lệch. */
export function ReviewBanner({ review }: { review: Review }) {
  const { sheet, people, previous } = review.detail;
  const dept = DEPARTMENT_LABELS[departmentOfServiceType(sheet.serviceType)];

  if (sheet.status === 'returned' && sheet.returnInfo)
    return (
      <Banner
        variant="danger"
        title={`Đã trả về: ${RETURN_REASON_LABELS[sheet.returnInfo.reason].toLowerCase()} — ${people[sheet.returnInfo.by] ?? ''}, ${formatDateTime(sheet.returnInfo.at)}`}
        detail={sheet.returnInfo.note}
      />
    );
  if (sheet.status === 'approved' || sheet.status === 'expired')
    return (
      <Banner
        variant={sheet.status === 'approved' ? 'success' : 'info'}
        title={`${sheet.status === 'approved' ? 'Đã duyệt' : 'Hết hiệu lực'} — hiệu lực ${sheet.effectiveFrom && sheet.effectiveTo ? formatDateRange(sheet.effectiveFrom, sheet.effectiveTo) : ''} · ${people[sheet.approvedBy ?? ''] ?? ''}`}
        detail={sheet.approvalNote}
      />
    );
  if (sheet.status === 'draft')
    return <Banner variant="info" title="Bảng đang ở trạng thái Nháp — chưa gửi duyệt" />;
  if (review.conflicts.length > 0) {
    const [first] = review.conflicts;
    const more = review.conflicts.length > 1 ? ` và ${review.conflicts.length - 1} ô khác` : '';
    return (
      <Banner
        variant="warning"
        title={`${review.conflicts.length} ô lệch bất thường — ${first.label} ${first.text}${more}`}
        detail="Đối chiếu với hợp đồng PDF trước khi duyệt."
        action={
          <Button variant="outline" size="sm" onClick={review.actions.nextConflict}>
            Tới ô lệch
          </Button>
        }
      />
    );
  }
  if (review.outOfDepartment) return <Banner variant="info" title={`Thuộc bộ phận ${dept} — chỉ xem`} />;
  return (
    <Banner
      variant="info"
      title={`Không có ô lệch bất thường${previous ? ` so với ${previous.season.name}` : ''}`}
      detail="Đối chiếu với hợp đồng PDF trước khi duyệt."
    />
  );
}
