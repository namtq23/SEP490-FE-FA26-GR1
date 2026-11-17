import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DAY_PRESETS, MAX_DAYS, MIN_DAYS, nightsLabel } from '../utils/tour-header';
import s from './DayCountField.module.css';

/**
 * Ô số ngày gọn: nút −/+, ô gõ số hẹp và chip chọn nhanh 2N1Đ… Giữ chữ người dùng gõ (`value` là
 * chuỗi) để báo lỗi đúng thay vì tự ép về số.
 */
export function DayCountField({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string;
  onChange: (text: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= MIN_DAYS && n <= MAX_DAYS;
  const step = (delta: number) => {
    const base = Number.isInteger(n) ? n : MIN_DAYS;
    onChange(String(Math.min(MAX_DAYS, Math.max(MIN_DAYS, base + delta))));
  };
  return (
    <div className={s.field}>
      <label htmlFor="tour-days" className={s.label}>
        Số ngày *
      </label>
      <div className={s.row}>
        <div className={s.stepper} data-invalid={!!error || undefined}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Bớt 1 ngày"
            disabled={disabled || (valid && n <= MIN_DAYS)}
            onClick={() => step(-1)}
          >
            <Minus aria-hidden />
          </Button>
          <input
            id="tour-days"
            inputMode="numeric"
            aria-invalid={!!error || undefined}
            aria-describedby={error ? 'tour-days-error' : 'tour-days-hint'}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value.replace(/[^\d.,-]/g, ''))}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Thêm 1 ngày"
            disabled={disabled || (valid && n >= MAX_DAYS)}
            onClick={() => step(1)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
        <span className={s.nights} id="tour-days-hint">
          {valid ? `${n} ngày ${n - 1} đêm` : `${MIN_DAYS}–${MAX_DAYS} ngày`}
        </span>
        <div className={s.presets} role="group" aria-label="Chọn nhanh thời lượng">
          {DAY_PRESETS.map((d) => (
            <button
              key={d}
              type="button"
              className={s.preset}
              aria-pressed={n === d}
              disabled={disabled}
              onClick={() => onChange(String(d))}
            >
              {nightsLabel(d)}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p id="tour-days-error" role="alert" className={s.error}>
          {error}
        </p>
      )}
    </div>
  );
}
