import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { CURRENCY_SYMBOL } from '@/lib/format';
import {
  caretAfterDigits,
  digitsBefore,
  formatMoneyInput,
  moneyToInput,
  parseMoneyInput,
} from '@/lib/money-input';
import { cn } from '@/lib/utils';
import type { Currency } from '@/types/common';

interface MoneyInputProps extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'defaultValue'
> {
  /** Số thuần (gửi/nhận API); null = trống. */
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  currency: Currency;
  /** Ẩn ký hiệu ₫ / US$ ở cuối ô. */
  hideSymbol?: boolean;
}

/**
 * Ô nhập giá tự định dạng khi gõ (1.250.000 ₫ · 507,50 US$), trả về số thuần.
 * Giữ vị trí con trỏ khi chèn dấu ngăn nghìn. Dùng với react-hook-form qua `Controller`.
 */
export function MoneyInput({ value, onChange, currency, hideSymbol, className, ...props }: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => moneyToInput(value, currency));
  const caret = useRef<number | null>(null);

  // Giá trị đổi từ ngoài (reset form, nạp API, đổi tiền tệ) → định dạng lại; bỏ qua khi chính ô vừa phát ra số đó.
  const [prev, setPrev] = useState({ value, currency });
  if (prev.value !== value || prev.currency !== currency) {
    setPrev({ value, currency });
    if (parseMoneyInput(text, currency) !== (value ?? null) || prev.currency !== currency) {
      setText(moneyToInput(value, currency));
    }
  }

  useLayoutEffect(() => {
    if (caret.current !== null && inputRef.current === document.activeElement) {
      inputRef.current?.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  }, [text]);

  return (
    <div className={cn('relative', className)}>
      <Input
        {...props}
        ref={inputRef}
        type="text"
        inputMode={currency === 'VND' ? 'numeric' : 'decimal'}
        className={cn('num text-right', !hideSymbol && 'pr-12')}
        value={text}
        onChange={(e) => {
          const raw = e.target.value;
          const next = formatMoneyInput(raw, currency);
          caret.current = caretAfterDigits(next, digitsBefore(raw, e.target.selectionStart ?? raw.length));
          setText(next);
          onChange(parseMoneyInput(next, currency));
        }}
        onBlur={(e) => {
          // Rời ô: bỏ dấu "," thừa ở cuối.
          setText(moneyToInput(parseMoneyInput(text, currency), currency));
          props.onBlur?.(e);
        }}
      />
      {!hideSymbol && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-caption text-ink-3">
          {CURRENCY_SYMBOL[currency]}
        </span>
      )}
    </div>
  );
}
