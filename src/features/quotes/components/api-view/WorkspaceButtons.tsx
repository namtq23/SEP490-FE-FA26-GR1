import { Button } from '@/components/ui/button';
import { RowMenu } from '@/components/common/RowMenu';
import { Copy } from 'lucide-react';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { useApiWorkspaceControls } from './ApiWorkspaceControls';

export function WorkspaceButtons({
  editable,
  canManage,
  detail,
  controls,
  hideHeaderEdit = false,
}: {
  editable: boolean;
  canManage: boolean;
  detail: BackendQuotationDetail;
  controls: ReturnType<typeof useApiWorkspaceControls>;
  hideHeaderEdit?: boolean;
}) {
  const button = (
    kind: 'header' | 'send' | 'cancel' | 'review' | 'confirm' | 'versions',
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
      {editable && (
        <>
          {!hideHeaderEdit && button('header', 'Sửa thông tin đoàn')}
          {button('send', 'Đánh dấu đã gửi', true)}
        </>
      )}
      {canManage && detail.status === 'SENT' && button('review', 'Đối tác đang xem xét')}
      {canManage && (detail.status === 'SENT' || detail.status === 'UNDER_REVIEW') && (
        <>
          {button('cancel', 'Huỷ báo giá')}
          {button('confirm', 'Xác nhận chốt', true)}
        </>
      )}
      {canManage && (
        <RowMenu
          label="Thao tác khác với báo giá"
          items={[
            {
              key: 'versions',
              label: 'Tạo bản sửa mới',
              icon: Copy,
              disabled: controls.pending,
              onSelect: () => controls.open({ kind: 'versions' }),
            },
          ]}
        />
      )}
    </>
  );
}
