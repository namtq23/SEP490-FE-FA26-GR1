import { Button } from '@/components/ui/button';
import { RowMenu } from '@/components/common/RowMenu';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Copy, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useDeleteQuotation } from '../../hooks/use-quotes';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { useApiWorkspaceControls } from './ApiWorkspaceControls';

export function WorkspaceButtons({
  editable,
  canManage,
  detail,
  controls,
  hideHeaderEdit = false,
  deletable = false,
}: {
  editable: boolean;
  canManage: boolean;
  detail: BackendQuotationDetail;
  controls: ReturnType<typeof useApiWorkspaceControls>;
  hideHeaderEdit?: boolean;
  /** Nháp chưa từng gửi, của mình → cho xoá. */
  deletable?: boolean;
}) {
  const navigate = useNavigate();
  const remove = useDeleteQuotation();
  const [confirmDelete, setConfirmDelete] = useState(false);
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
              label: 'Tạo phiên bản mới',
              icon: Copy,
              disabled: controls.pending,
              onSelect: () => controls.open({ kind: 'versions' }),
            },
            {
              key: 'delete',
              label: 'Xoá báo giá nháp',
              icon: Trash2,
              destructive: true,
              separatorBefore: true,
              hidden: !deletable,
              onSelect: () => setConfirmDelete(true),
            },
          ]}
        />
      )}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Xoá báo giá nháp?"
        description="Báo giá chưa gửi nên xoá được. Tour và dữ liệu giá không bị ảnh hưởng."
        confirmLabel="Xoá nháp"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(String(detail.id), {
            onSuccess: () => void navigate('/quotes?status=draft', { replace: true }),
          })
        }
      />
    </>
  );
}
