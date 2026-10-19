import type { ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Hệ quả của hành động (vd "Dòng ở Ngày 2 sẽ bị bỏ khỏi báo giá; tổng tính lại ngay."). */
  description?: ReactNode;
  /** Nội dung thêm dưới mô tả (tóm tắt thay đổi…). */
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Đang chạy (mutation): nút xác nhận vô hiệu, hộp không tự đóng. */
  pending?: boolean;
  /**
   * Bấm xác nhận. Hộp KHÔNG tự đóng — nơi gọi đóng khi xong (đóng ngay, hoặc sau khi mutation thành
   * công để lỗi còn hiện trong hộp).
   */
  onConfirm: () => void;
}

/** Hộp xác nhận một tầng (AlertDialog): tiêu đề serif, mô tả hệ quả, hành động chính bên phải. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = 'Huỷ',
  destructive,
  pending,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif text-section text-ink">{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription asChild>
              <div className="text-body text-ink-2">{description}</div>
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
