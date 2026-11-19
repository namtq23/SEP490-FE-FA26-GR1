import { useState } from 'react';
import { Copy, FileText, Printer, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { RowMenu } from '@/components/common/RowMenu';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useDeleteQuotation, useDuplicateQuotation } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';

/** Báo giá xoá được: Nháp chưa từng gửi, của chính mình. Bản đã gửi/chốt thì Huỷ hoặc tạo phiên bản mới. */
const isDeletableDraft = (quote: Quotation) => quote.status === 'draft' && !quote.sentAt;

/** Menu ⋯ cuối dòng danh sách: Mở · Xem bản in · Nhân bản · Xoá nháp (khi có quyền sửa). */
export function QuoteRowMenu({ quote }: { quote: Quotation }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const duplicate = useDuplicateQuotation();
  const remove = useDeleteQuotation();
  const [confirm, setConfirm] = useState(false);
  const canEdit = can('quotes.edit', { ownerId: quote.ownerId });

  return (
    <>
      <RowMenu
        label={`Thao tác với ${quote.code}`}
        items={[
          {
            key: 'open',
            label: 'Mở báo giá',
            icon: FileText,
            onSelect: () => navigate(`/quotes/${quote.id}`),
          },
          {
            key: 'print',
            label: 'Xem bản in',
            icon: Printer,
            onSelect: () => navigate(`/quotes/${quote.id}/print`),
          },
          {
            key: 'duplicate',
            label: 'Nhân bản',
            icon: Copy,
            hidden: !canEdit,
            disabled: duplicate.isPending,
            separatorBefore: true,
            onSelect: () =>
              duplicate.mutate(quote.id, { onSuccess: (copy) => navigate(`/quotes/${copy.id}`) }),
          },
          {
            key: 'delete',
            label: 'Xoá báo giá nháp',
            icon: Trash2,
            destructive: true,
            hidden: !canEdit || !isDeletableDraft(quote),
            onSelect: () => setConfirm(true),
          },
        ]}
      />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Xoá báo giá nháp ${quote.code}?`}
        description="Báo giá chưa gửi nên xoá được. Tour và dữ liệu giá không bị ảnh hưởng."
        confirmLabel="Xoá nháp"
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate(quote.id, { onSuccess: () => setConfirm(false) })}
      />
    </>
  );
}
