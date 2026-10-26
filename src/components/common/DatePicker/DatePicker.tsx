import { CalendarDays } from 'lucide-react';
import { useState, type ReactNode, type Ref } from 'react';
import { vi } from 'react-day-picker/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ISODate } from '@/types/common';

interface DatePickerProps {
  id?: string;
  /** `yyyy-MM-dd`; rỗng = chưa chọn (hiện placeholder). */
  value: ISODate | '' | null | undefined;
  onChange: (value: ISODate) => void;
  onBlur?: () => void;
  /** Có thì hiện "Xoá ngày" trong lịch (ô ngày tuỳ chọn, bộ lọc). */
  onClear?: () => void;
  min?: ISODate;
  max?: ISODate;
  /** Nhãn ARIA khi không có <label>. */
  ariaLabel?: string;
  /** Chữ trước ngày trong nút, vd "Ngày dùng". */
  prefix?: ReactNode;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  disabled?: boolean;
  className?: string;
  /** react-hook-form `field.ref` → focus khi lưu còn lỗi. */
  ref?: Ref<HTMLButtonElement>;
  /** Có ô chọn tháng + năm ở đầu lịch (nhảy nhanh tới ngày xa), năm từ hiện tại −5 tới +5. Mặc định tắt. */
  monthYearSelect?: boolean;
}

const YEAR_SPAN = 5;

const toDate = (iso: ISODate) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date): ISODate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Chọn ngày dd/MM/yyyy (Popover + Calendar tiếng Việt), không phụ thuộc định dạng ngày của trình duyệt.
 * Thay mọi `<input type="date">` của app.
 */
export function DatePicker(p: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const value = p.value || undefined;
  const invalid = p.invalid ?? p['aria-invalid'];
  const describedBy = p.describedBy ?? p['aria-describedby'];
  const disabled = [
    ...(p.min ? [{ before: toDate(p.min) }] : []),
    ...(p.max ? [{ after: toDate(p.max) }] : []),
  ];
  const shown = value ? formatDate(value) : (p.placeholder ?? 'dd/mm/yyyy');
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) p.onBlur?.();
      }}
    >
      <PopoverTrigger asChild>
        <button
          ref={p.ref}
          id={p.id}
          type="button"
          disabled={p.disabled}
          aria-label={p.ariaLabel ? `${p.ariaLabel}: ${value ? shown : 'chưa chọn'}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(
            'inline-flex h-8 items-center gap-2 rounded-md border border-rule-strong bg-sheet px-2.5 text-left text-table text-ink hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger',
            p.className,
          )}
        >
          <CalendarDays aria-hidden className="size-4 shrink-0 text-ink-3" />
          {p.prefix && <span className="text-ink-3">{p.prefix}</span>}
          <span className={cn('tabular-nums', !value && 'text-ink-3')}>{shown}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={vi}
          selected={value ? toDate(value) : undefined}
          defaultMonth={value ? toDate(value) : p.min ? toDate(p.min) : undefined}
          disabled={disabled}
          {...(p.monthYearSelect && {
            captionLayout: 'dropdown' as const,
            startMonth: new Date(new Date().getFullYear() - YEAR_SPAN, 0),
            endMonth: new Date(new Date().getFullYear() + YEAR_SPAN, 11),
          })}
          onSelect={(d) => {
            if (!d) return;
            p.onChange(toIso(d));
            setOpen(false);
            p.onBlur?.();
          }}
        />
        {p.onClear && value && (
          <div className="border-t border-rule p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                p.onClear?.();
                setOpen(false);
              }}
            >
              Xoá ngày
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
