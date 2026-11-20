import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { parseCellNumber } from '../../utils/cell-number';

interface InlineNumberCellProps {
  /** Giá trị hiện tại (để điền sẵn khi sửa). */
  value: number;
  display: ReactNode;
  editable: boolean;
  /** Nhãn cho trình đọc màn hình, vd "Bán/đv của Furama Resort Đà Nẵng". */
  label: string;
  decimals?: 0 | 2;
  /** Để trống = trở về mặc định (FOC theo chính sách NCC, giá theo markup). */
  allowEmpty?: boolean;
  /** Hiện khung ô nhập ngay cả khi chưa focus (cột markup). */
  outlined?: boolean;
  onCommit: (value: number | null) => void;
}

function toText(value: number, decimals: 0 | 2): string {
  return decimals === 0 ? String(value) : value.toFixed(2).replace('.', ',');
}

/**
 * Ô sửa tại chỗ (SL, FOC NCC, Bán/đv): gạch chân nét đứt khi hover; `Enter` hoặc gõ số để sửa,
 * `Enter` lưu, `Tab` lưu rồi sang ô sửa kế, `Esc` huỷ. Giá trị sai → viền danger, không lưu.
 */
export function InlineNumberCell({
  value,
  display,
  editable,
  label,
  decimals = 0,
  allowEmpty,
  outlined,
  onCommit,
}: InlineNumberCellProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? undefined : parseCellNumber(draft, decimals);
  const invalid = draft !== null && (parsed === undefined || (parsed === null && !allowEmpty));

  if (!editable) return <span className="num block">{display}</span>;

  const commit = () => {
    if (draft !== null && !invalid && parsed !== undefined) {
      if (parsed !== value) onCommit(parsed);
    }
    setDraft(null);
  };

  if (draft !== null) {
    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!invalid) commit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setDraft(null);
      } else if (e.key === 'Tab') commit();
    };
    return (
      <input
        autoFocus
        inputMode="decimal"
        aria-label={label}
        aria-invalid={invalid}
        title={invalid ? 'Nhập số không âm' : undefined}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        onFocus={(e) => e.currentTarget.select()}
        className={cn(
          'num h-6 w-full rounded-sm border border-primary bg-sheet px-1 text-right outline-none',
          invalid && 'border-danger',
        )}
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={`${label}: sửa`}
      onClick={() => setDraft(toText(value, decimals))}
      onKeyDown={(e) => {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          setDraft(e.key);
        } else if (e.key === 'F2') setDraft(toText(value, decimals));
      }}
      className={cn(
        'num block w-full cursor-text rounded-sm text-right decoration-rule-strong decoration-dashed underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring',
        outlined && 'min-h-6 border border-rule-strong bg-sheet px-1.5 py-0.5 text-left',
      )}
    >
      {display}
    </button>
  );
}
