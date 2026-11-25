import { useState } from 'react';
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

interface CompleteGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupName: string;
  endDate: string;
  hasFeedback: boolean;
  pending?: boolean;
  /** Ném lỗi khi không lưu được để giữ hộp thoại mở. */
  onConfirm: (reason: string | undefined) => Promise<unknown>;
  onOpenFeedback?: () => void;
}

/** UC-D07: Hoàn tất đoàn. Chưa có feedback thì bắt buộc ghi lý do bỏ qua (DB cũng kiểm tra). */
export function CompleteGroupDialog({
  open,
  onOpenChange,
  groupName,
  endDate,
  hasFeedback,
  pending,
  onConfirm,
  onOpenFeedback,
}: CompleteGroupDialogProps) {
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();
  const tourEnded = endDate.slice(0, 10) <= new Date().toISOString().slice(0, 10);
  const canSubmit = (hasFeedback || trimmed.length > 0) && !pending;

  const submit = async () => {
    if (!canSubmit) return;
    try {
      await onConfirm(trimmed || undefined);
      setReason('');
      onOpenChange(false);
    } catch {
      // Lỗi đã hiện trên trang; giữ hộp thoại để thử lại.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hoàn tất {groupName}?</DialogTitle>
          <DialogDescription>
            Đoàn chuyển sang “Hoàn tất” và chỉ còn xem. Mở lại về “Chờ feedback” nếu cần nhập thêm phản hồi.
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
              {tourEnded
                ? `Tour đã kết thúc ${formatDate(endDate)}`
                : `Tour dự kiến kết thúc ${formatDate(endDate)}`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {hasFeedback ? (
              <>
                <Check aria-hidden className="size-3.5 shrink-0 text-success" />
                <span className="text-ink-2">Đã có feedback của khách</span>
              </>
            ) : (
              <>
                <CircleAlert aria-hidden className="size-3.5 shrink-0 text-gold-ink" />
                <span className="text-gold-ink">
                  Chưa có feedback ·{' '}
                  {onOpenFeedback ? (
                    <>
                      <button
                        type="button"
                        className="underline hover:text-ink"
                        onClick={() => {
                          onOpenChange(false);
                          onOpenFeedback();
                        }}
                      >
                        Nhập file
                      </button>{' '}
                      hoặc bỏ qua kèm lý do
                    </>
                  ) : (
                    'nhập file ở trang đoàn hoặc bỏ qua kèm lý do'
                  )}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="complete-group-reason">
            {hasFeedback ? 'Ghi chú hoàn tất (không bắt buộc)' : 'Lý do bỏ qua feedback *'}
          </Label>
          <Textarea
            id="complete-group-reason"
            rows={3}
            maxLength={2000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              hasFeedback ? 'Vd: Đã tổng hợp feedback và đóng đoàn' : 'Vd: Đoàn khách quen không thu feedback'
            }
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Để sau
          </Button>
          <Button onClick={() => void submit()} disabled={!canSubmit}>
            Hoàn tất
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
