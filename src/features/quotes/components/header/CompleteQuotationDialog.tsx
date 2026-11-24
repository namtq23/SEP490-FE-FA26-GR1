import { useState } from 'react';
import { Link } from 'react-router';
import { Check, CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import { useQuotationFeedback } from '../../hooks/use-quotation-feedback';
import type { Quotation } from '../../services/quotation.types';

interface CompleteQuotationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: Quotation;
  pending?: boolean;
  onConfirm: (reason: string) => Promise<unknown>;
}

/** UC-D07: Hoàn tất báo giá — kiểm tra ngày kết thúc tour & feedback; nếu chưa có feedback bắt buộc nhập lý do bỏ qua. */
export function CompleteQuotationDialog({
  open,
  onOpenChange,
  quote,
  pending,
  onConfirm,
}: CompleteQuotationDialogProps) {
  const [reason, setReason] = useState('');
  const feedback = useQuotationFeedback(quote.id);

  const todayIso = new Date().toISOString().slice(0, 10);
  const endDate = quote.apiDetail?.endDate;
  const tourEnded = endDate ? endDate.slice(0, 10) <= todayIso : false;
  const feedbackCount = feedback.data?.count ?? 0;
  const hasFeedback = feedbackCount > 0;
  const trimmed = reason.trim();
  const canSubmit = !feedback.isPending && (hasFeedback || trimmed.length > 0) && !pending;

  const handleConfirm = async () => {
    if (!canSubmit) return;
    const finalReason = trimmed || `Đã nhập ${feedbackCount} phản hồi feedback`;
    try {
      await onConfirm(finalReason);
      setReason('');
      onOpenChange(false);
    } catch {
      // Lỗi đã báo bằng toast; giữ hộp thoại để thử lại.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hoàn tất {quote.code}?</DialogTitle>
          <DialogDescription>
            Đóng báo giá ở trạng thái cuối “Hoàn tất”. Thông tin đoàn, visa và feedback sẽ bị khoá cho đến khi mở lại.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 rounded-lg border border-rule bg-sheet px-3.5 py-2.5 text-caption">
          <div className="flex items-center gap-2">
            {tourEnded ? (
              <Check aria-hidden className="size-3.5 shrink-0 text-success" />
            ) : (
              <CircleAlert aria-hidden className="size-3.5 shrink-0 text-gold-ink" />
            )}
            <span className={tourEnded ? 'text-ink-2' : 'text-gold-ink'}>
              {endDate
                ? tourEnded
                  ? `Tour đã kết thúc ${formatDate(endDate)}`
                  : `Tour dự kiến kết thúc ${formatDate(endDate)}`
                : 'Chưa có ngày kết thúc tour'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {feedback.isPending ? (
              <span className="text-ink-3">Đang kiểm tra feedback...</span>
            ) : hasFeedback ? (
              <>
                <Check aria-hidden className="size-3.5 shrink-0 text-success" />
                <span className="text-ink-2">Đã có {feedbackCount} phản hồi feedback</span>
              </>
            ) : (
              <>
                <CircleAlert aria-hidden className="size-3.5 shrink-0 text-gold-ink" />
                <span className="text-gold-ink">
                  Chưa có feedback ·{' '}
                  <Link
                    to={`/quotes/${quote.id}/feedback`}
                    className="underline hover:text-ink"
                    onClick={() => onOpenChange(false)}
                  >
                    Nhập file
                  </Link>{' '}
                  hoặc bỏ qua kèm lý do
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="complete-reason">
            {hasFeedback ? 'Ghi chú hoàn tất (không bắt buộc)' : 'Lý do bỏ qua feedback *'}
          </Label>
          <Textarea
            id="complete-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              hasFeedback
                ? 'Vd: Đã tổng hợp feedback và đóng đoàn'
                : 'Vd: Đoàn khách quen không thu feedback giấy/form'
            }
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Để sau
          </Button>
          <Button onClick={handleConfirm} disabled={!canSubmit}>
            Hoàn tất
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
