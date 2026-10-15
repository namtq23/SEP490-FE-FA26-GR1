import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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

const schema = z.object({
  reason: z.string().trim().min(3, 'Nhập lý do (ít nhất 3 ký tự)').max(300, 'Lý do tối đa 300 ký tự'),
});
type Values = z.input<typeof schema>;

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  label: string;
  placeholder?: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: (reason: string) => void | Promise<unknown>;
}

/** Hộp thoại có lý do bắt buộc (Huỷ báo giá, Bỏ áp quy tắc) — lỗi hiện dưới trường, không vô hiệu nút. */
export function ReasonDialog(props: ReasonDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">{props.open && <ReasonForm {...props} />}</DialogContent>
    </Dialog>
  );
}

function ReasonForm({
  onOpenChange,
  title,
  description,
  label,
  placeholder,
  confirmLabel,
  destructive,
  onConfirm,
}: ReasonDialogProps) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { reason: '' } });
  const error = form.formState.errors.reason?.message;
  const submit = form.handleSubmit(async ({ reason }) => {
    try {
      await onConfirm(reason.trim());
      onOpenChange(false);
    } catch {
      // Lỗi đã báo bằng toast; giữ hộp thoại và lý do đã nhập để thử lại.
    }
  });

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <DialogHeader>
        <DialogTitle className="font-serif text-section">{title}</DialogTitle>
        {description && <DialogDescription className="text-body text-ink-2">{description}</DialogDescription>}
      </DialogHeader>
      <div className="grid gap-1.5">
        <Label htmlFor="reason-field">
          {label} <span className="font-normal text-ink-3">(bắt buộc)</span>
        </Label>
        <Textarea
          id="reason-field"
          rows={3}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? 'reason-error' : undefined}
          {...form.register('reason')}
        />
        {error && (
          <p id="reason-error" className="inline-flex items-center gap-1 text-caption text-danger">
            <CircleAlert aria-hidden className="size-3.5" /> {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Huỷ
        </Button>
        <Button
          type="submit"
          variant={destructive ? 'destructive' : 'default'}
          disabled={form.formState.isSubmitting}
        >
          {confirmLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
