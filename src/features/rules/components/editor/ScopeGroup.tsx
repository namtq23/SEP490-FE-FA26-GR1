import { Plus, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { clsx } from 'clsx';

export interface ScopeOption {
  id: string;
  name: string;
}

interface ScopeGroupProps {
  label: string;
  options: ScopeOption[];
  /** null = Tất cả; [] = chưa chọn (lỗi). */
  value: string[] | null;
  onChange: (value: string[] | null) => void;
  /** Chọn đúng một giá trị: chọn mục mới thay mục cũ; bỏ chọn → []. */
  single?: boolean;
  /** Có mục "Tất cả" (null) hay không — quy tắc xe bắt buộc chọn một vùng miền. */
  allowAll?: boolean;
  invalid?: boolean;
  disabled?: boolean;
}

const CHIP = 'inline-flex h-7 items-center gap-1 rounded-sm border px-2 text-table';

/** Một nhóm phạm vi dạng chip: "Hạng sao: 4★ ×" … hoặc "Phân khúc: Tất cả"; bấm để chọn trong danh sách. */
export function ScopeGroup({
  label,
  options,
  value,
  onChange,
  single,
  allowAll = true,
  invalid,
  disabled,
}: ScopeGroupProps) {
  const nameOf = (id: string) => options.find((o) => o.id === id)?.name ?? id;
  const toggle = (id: string, on: boolean) => {
    if (single) {
      onChange(on ? [id] : []);
      return;
    }
    const current = value ?? [];
    onChange(
      on
        ? options.filter((o) => current.includes(o.id) || o.id === id).map((o) => o.id)
        : current.filter((v) => v !== id),
    );
  };
  const trigger =
    allowAll && value === null ? (
      <button
        type="button"
        disabled={disabled}
        className={clsx(CHIP, 'border-rule-strong bg-sheet-2 text-ink-2 hover:bg-sheet')}
      >
        {label}: Tất cả
      </button>
    ) : (
      <button
        type="button"
        disabled={disabled}
        aria-label={`Chọn ${label.toLowerCase()}`}
        className={clsx(
          CHIP,
          'border-dashed border-rule-strong px-1.5 text-ink-3 hover:text-ink',
          invalid && 'border-danger text-danger',
        )}
      >
        {!value || value.length === 0 ? `${label}: chưa chọn` : <Plus aria-hidden className="size-3.5" />}
      </button>
    );

  return (
    <>
      {value?.map((id, i) => (
        <span key={id} className={clsx(CHIP, 'border-primary/40 bg-primary-wash text-primary-ink')}>
          {i === 0 ? `${label}: ` : ''}
          {nameOf(id)}
          {!disabled && (
            <button
              type="button"
              onClick={() => toggle(id, false)}
              className="rounded-sm p-0.5 hover:bg-sheet focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Bỏ ${nameOf(id)}`}
            >
              <X aria-hidden className="size-3" />
            </button>
          )}
        </span>
      ))}
      <Popover>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-2">
          <fieldset className="grid gap-1">
            <legend className="sr-only">{label}</legend>
            {allowAll && (
              <>
                <label className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-table hover:bg-sheet-2">
                  <Checkbox
                    checked={value === null}
                    onCheckedChange={(c) => onChange(c === true ? null : [])}
                  />
                  Tất cả
                </label>
                <div className="my-1 border-t border-rule" />
              </>
            )}
            {options.map((o) => (
              <label
                key={o.id}
                className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-table hover:bg-sheet-2"
              >
                <Checkbox
                  checked={value?.includes(o.id) ?? false}
                  onCheckedChange={(c) => toggle(o.id, c === true)}
                />
                {o.name}
              </label>
            ))}
          </fieldset>
        </PopoverContent>
      </Popover>
    </>
  );
}
