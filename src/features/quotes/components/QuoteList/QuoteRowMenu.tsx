import { Copy, FileText, Printer, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { RowMenu } from '@/components/common/RowMenu';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useDuplicateQuotation } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';
import { DeleteDraft } from './DeleteDraft';
import { httpClient } from '@/lib/http-client';
import { USE_MOCK } from '@/lib/config';

/** Menu ⋯ cuối dòng danh sách: Mở · Xem bản in · Nhân bản (khi có quyền sửa). */
export function QuoteRowMenu({ quote }: { quote: Quotation }) {
  const navigate = useNavigate();
  const { can, user } = usePermissions();
  const duplicate = useDuplicateQuotation();
  // Xoá nháp / nhân bản ở danh sách: chỉ người tạo (BE chặn người khác, kể cả Quản lý).
  // Người được cấp quyền thao tác trong trang báo giá.
  const canDuplicate = can('quotes.edit') && !!user && quote.ownerId === user.id;

  const menu = (onDelete?: () => void, pending = false) => (
    <RowMenu
      label={`Thao tác với ${quote.code}`}
      items={[
        { key: 'open', label: 'Mở báo giá', icon: FileText, onSelect: () => navigate(`/quotes/${quote.id}`) },
        {
          key: 'print',
          label: 'Xem bản in',
          icon: Printer,
          onSelect: () => navigate(`/quotes/${quote.id}/print`),
        },
        {
          key: 'delete',
          label: 'Xoá báo giá nháp',
          icon: Trash2,
          hidden: !onDelete,
          disabled: pending,
          onSelect: () => onDelete?.(),
          separatorBefore: true,
          destructive: true,
        },
        {
          key: 'duplicate',
          label: 'Nhân bản',
          icon: Copy,
          hidden: !canDuplicate,
          disabled: duplicate.isPending,
          separatorBefore: true,
          onSelect: () => duplicate.mutate(quote.id, { onSuccess: (copy) => navigate(`/quotes/${copy.id}`) }),
        },
      ]}
    />
  );
  return canDuplicate && quote.status === 'draft' && !quote.sentAt && !USE_MOCK ? (
    <DeleteDraft
      what={`báo giá nháp ${quote.code}`}
      detail="Chỉ xoá phiên bản nháp này; các phiên bản khác được giữ nguyên."
      run={() => httpClient.delete<void>(`/quotations/${quote.id}`)}
      refresh={['quotes']}
      trigger={menu}
    />
  ) : (
    menu()
  );
}
