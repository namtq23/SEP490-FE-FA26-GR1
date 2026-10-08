import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  /** id của ô nhập; lỗi/gợi ý có id `${id}-error` / `${id}-hint` (đi cùng `fieldA11y`). */
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  /**
   * caption = nhãn chữ thường đậm ink-2 (mặc định: form NCC, báo giá, khảo sát) ·
   * caps = nhãn `{typography.label}` chữ hoa ink-3 (Sheet quy tắc, cấu hình, quản trị — S21–S27).
   */
  labelStyle?: 'caption' | 'caps';
  className?: string;
  children: ReactNode;
}

/**
 * Trường form (DESIGN › Form & lỗi trường): nhãn trên trường, "(bắt buộc)" ở nhãn; lỗi là dòng caption
 * danger kèm icon dưới trường, gắn `aria-describedby` qua `fieldA11y`.
 */
export function FormField({
  id,
  label,
  required,
  error,
  hint,
  labelStyle = 'caption',
  className,
  children,
}: FormFieldProps) {
  const caps = labelStyle === 'caps';
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label
        htmlFor={id}
        className={cn(
          'block leading-snug',
          caps ? 'text-label text-ink-3 uppercase' : 'text-caption font-semibold text-ink-2',
        )}
      >
        {label}
        {required && (
          <span className={cn('font-normal', caps ? 'tracking-normal normal-case' : 'text-ink-3')}>
            {' '}
            (bắt buộc)
          </span>
        )}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="inline-flex items-start gap-1 text-caption text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-caption text-ink-3">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
