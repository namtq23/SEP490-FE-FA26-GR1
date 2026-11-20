import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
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
  /** Giới hạn giá trị (vd SL ≥ 1, markup ≤ 1000%). */
  min?: number;
  max?: number;
  /** Tên ngắn của trường trong câu báo lỗi, vd "Markup". */
  fieldName?: string;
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
  min,
  max,
  fieldName = 'Giá trị',
  onCommit,
}: InlineNumberCellProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? undefined : parseCellNumber(draft, decimals);
  const error = draft === null ? null : validate(parsed, { allowEmpty, min, max, decimals });
  const invalid = error !== null;

  if (!editable) return <span className="num block">{display}</span>;

  const commit = () => {
    if (draft !== null && error) {
      // Không lưu âm thầm giá trị sai: báo rõ lý do, giữ nguyên giá trị cũ.
      toast.error(`${fieldName}: ${error}`, { description: 'Đã giữ nguyên giá trị cũ.' });
    } else if (draft !== null && parsed !== undefined && parsed !== value) onCommit(parsed);
    setDraft(null);
  };

  if (draft !== null) {
    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setDraft(null);
      } else if (e.key === 'Tab') commit();
    };
    return (
      <span className="relative block">
        <input
          autoFocus
          inputMode="decimal"
          aria-label={label}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${label}-error` : undefined}
          title={error ?? undefined}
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
        {error && (
          <span
            id={`${label}-error`}
            role="alert"
            className="text-white absolute top-full right-0 z-10 mt-0.5 rounded-sm bg-danger px-1.5 py-0.5 text-caption whitespace-nowrap shadow"
          >
            {error}
          </span>
        )}
      </span>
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

/** Lý do giá trị sai (null = hợp lệ). Số kiểu vi-VN: "12", "12,5". */
function validate(
  parsed: number | null | undefined,
  o: { allowEmpty?: boolean; min?: number; max?: number; decimals: 0 | 2 },
): string | null {
  if (parsed === undefined)
    return o.decimals === 0 ? 'chỉ nhập số nguyên, không chữ hay ký tự khác' : 'chỉ nhập số, vd 12 hoặc 12,5';
  if (parsed === null) return o.allowEmpty ? null : 'không được để trống';
  if (o.min !== undefined && parsed < o.min) return `tối thiểu ${o.min}`;
  if (o.max !== undefined && parsed > o.max) return `tối đa ${o.max.toLocaleString('vi-VN')}`;
  return null;
}
