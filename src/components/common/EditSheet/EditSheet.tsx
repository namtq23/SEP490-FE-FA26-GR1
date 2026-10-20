import type { LucideIcon } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from '../ConfirmDialog';

interface EditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Có thay đổi chưa lưu → đóng sẽ hỏi "Bỏ thay đổi chưa lưu?". */
  dirty?: boolean;
  /** Chỉ xem: không có nút Lưu, nút trái thành "Đóng". */
  readOnly?: boolean;
  /** Nhận sự kiện submit (đã preventDefault) — truyền thẳng `handleSubmit(save)` của react-hook-form được. */
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  submitting?: boolean;
  /** Bên phải tiêu đề Sheet (vd nút mở rộng, thao tác phụ). */
  headerEnd?: ReactNode;
  /** Bên trái chân Sheet (vd "Đề xuất dùng chung"). */
  footerStart?: ReactNode;
  /** Thay toàn bộ nút bên phải chân Sheet. */
  footerEnd?: ReactNode;
  children: ReactNode;
  className?: string;
  size?: 'default' | 'narrow' | 'drawer' | 'wide';
}

/**
 * Khuôn "Sheet sửa" (DESIGN › Layout): Sheet phải `{spacing.drawer}` 720px, tiêu đề serif, form cuộn,
 * chân dính "Huỷ · Lưu". Nút Lưu không vô hiệu sẵn — bấm khi còn lỗi sẽ focus trường lỗi đầu tiên.
 */
export function EditSheet({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  dirty,
  readOnly,
  onSubmit,
  submitLabel = 'Lưu',
  submitting,
  headerEnd,
  footerStart,
  footerEnd,
  children,
  className,
  size = 'drawer',
}: EditSheetProps) {
  const [confirmClose, setConfirmClose] = useState(false);
  const requestClose = () =>
    dirty && !readOnly && !submitting ? setConfirmClose(true) : onOpenChange(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!readOnly) onSubmit?.(e);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <SheetContent side="right" size={size} className={cn('gap-0 p-0', className)}>
          <form onSubmit={submit} noValidate className="flex h-full min-h-0 flex-col">
            <SheetHeader className="gap-1 border-b border-rule px-6 py-4 pr-12">
              <div className="flex items-center justify-between gap-3">
                <SheetTitle className="flex items-center gap-2 font-serif text-section text-ink">
                  {Icon && <Icon aria-hidden className="size-4 text-ink-3" strokeWidth={1.75} />}
                  {title}
                </SheetTitle>
                {headerEnd}
              </div>
              <SheetDescription className={description ? 'text-caption text-ink-3' : 'sr-only'}>
                {description ?? title}
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            <div className="flex items-center gap-2 border-t border-rule-strong bg-sheet px-6 py-3">
              <div className="min-w-0 flex-1">{footerStart}</div>
              {footerEnd ?? (
                <>
                  <Button type="button" variant="outline" onClick={requestClose}>
                    {readOnly ? 'Đóng' : 'Huỷ'}
                  </Button>
                  {!readOnly && (
                    <Button type="submit" disabled={submitting}>
                      {submitting ? 'Đang lưu…' : submitLabel}
                    </Button>
                  )}
                </>
              )}
            </div>
          </form>
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Bỏ thay đổi chưa lưu?"
        description={`Những gì vừa nhập trong "${title}" sẽ mất.`}
        cancelLabel="Tiếp tục sửa"
        confirmLabel="Bỏ thay đổi"
        destructive
        onConfirm={() => {
          setConfirmClose(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
