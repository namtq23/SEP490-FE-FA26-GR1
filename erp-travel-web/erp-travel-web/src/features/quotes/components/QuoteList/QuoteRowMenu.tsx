import { Copy, FileText, Printer } from 'lucide-react';
import { useNavigate } from 'react-router';
import { RowMenu } from '@/components/common/RowMenu';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useDuplicateQuotation } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';

/** Menu ⋯ cuối dòng danh sách: Mở · Xem bản in · Nhân bản (khi có quyền sửa). */
export function QuoteRowMenu({ quote }: { quote: Quotation }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const duplicate = useDuplicateQuotation();
  const canDuplicate = can('quotes.edit', { ownerId: quote.ownerId });

  return (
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
}
