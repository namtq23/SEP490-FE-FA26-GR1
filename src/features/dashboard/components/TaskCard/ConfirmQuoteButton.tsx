import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { useConfirmQuotation } from '@/features/quotes/hooks/use-quotes';
import type { TaskItem } from '../../services/dashboard.types';

/** "Xác nhận" ngay trên thẻ báo giá Đã gửi — hỏi lại vì báo giá chuyển sang chỉ đọc. */
export function ConfirmQuoteButton({ quote }: { quote: NonNullable<TaskItem['confirmQuote']> }) {
  const [open, setOpen] = useState(false);
  const confirm = useConfirmQuotation();
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Xác nhận
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Xác nhận báo giá ${quote.code}?`}
        description={`Ghi nhận ${quote.partnerName} đã đồng ý. Báo giá chuyển sang Đã xác nhận, chỉ đọc, và vào nhóm đoàn sắp khởi hành.`}
        confirmLabel="Xác nhận"
        pending={confirm.isPending}
        onConfirm={() => confirm.mutate({ id: quote.id }, { onSuccess: () => setOpen(false) })}
      />
    </>
  );
}
