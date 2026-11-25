import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';
import { groupHref } from '../../utils/group-link';
import type { useApiWorkspaceControls } from './ApiWorkspaceControls';

export function WorkspaceButtons({
  quote,
  editable,
  canManage,
  detail,
  controls,
  hideHeaderEdit = false,
}: {
  quote: Quotation;
  editable: boolean;
  canManage: boolean;
  detail: BackendQuotationDetail;
  controls: ReturnType<typeof useApiWorkspaceControls>;
  hideHeaderEdit?: boolean;
}) {
  const button = (
    kind: 'header' | 'send' | 'cancel' | 'review' | 'confirm' | 'versions' | 'email',
    label: string,
    primary = false,
  ) => (
    <Button
      size="sm"
      variant={primary ? 'default' : 'outline'}
      disabled={controls.pending}
      onClick={() => controls.open({ kind })}
    >
      {label}
    </Button>
  );
  return (
    <>
      <Button variant="outline" size="sm" asChild>
        <a href={`/quotes/${detail.id}/print`} target="_blank" rel="noreferrer">
          Xem bản in
        </a>
      </Button>
      {detail.status === 'CONFIRMED' && (
        <>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/quotes/${detail.id}/guide-print`}>PDF cho HDV</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/quotes/${detail.id}/estimate`}>Dự toán</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/quotes/${detail.id}/feedback`}>Feedback</Link>
          </Button>
        </>
      )}
      {editable && (
        <>
          {!hideHeaderEdit && button('header', 'Sửa thông tin đoàn')}
          {button('send', 'Gửi báo giá', true)}
        </>
      )}
      {canManage &&
        ['SENT', 'UNDER_REVIEW', 'CONFIRMED'].includes(detail.status) &&
        button('email', 'Gửi email')}
      {canManage && detail.status === 'SENT' && button('review', 'Đối tác đang xem xét')}
      {canManage && (detail.status === 'SENT' || detail.status === 'UNDER_REVIEW') && (
        <>
          {button('cancel', 'Huỷ báo giá')}
          {button('confirm', 'Xác nhận chốt', true)}
        </>
      )}
      {detail.status === 'CONFIRMED' && quote.groupId && (
        <Button size="sm" asChild>
          <Link to={groupHref(quote.groupId)}>Mở đoàn</Link>
        </Button>
      )}
    </>
  );
}
