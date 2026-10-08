import { CURRENCY_SYMBOL, formatAmount } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Currency } from '@/types/common';

interface MoneyTextProps {
  value: number | null | undefined;
  currency: Currency;
  /** Đơn vị sau ký hiệu tiền, vd "/phòng/đêm", "/pax". */
  unit?: string;
  /** Ẩn ký hiệu ₫ / US$ (khi tiêu đề cột đã ghi đơn vị). */
  hideSymbol?: boolean;
  /** Chữ khi không có giá trị. */
  placeholder?: string;
  className?: string;
  /** Lớp cho phần ký hiệu/đơn vị (vd nền teal cần `text-on-primary`). */
  unitClassName?: string;
}

/**
 * Số tiền vi-VN: tabular, căn phải, đơn vị nhỏ màu mờ (`4.250.000 ₫`, `507,50 US$`).
 * Số âm có dấu − và màu danger. Không rút gọn (k, tr).
 */
export function MoneyText({
  value,
  currency,
  unit,
  hideSymbol,
  placeholder = '—',
  className,
  unitClassName,
}: MoneyTextProps) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return <span className={cn('num text-ink-3', className)}>{placeholder}</span>;
  }
  const negative = value < 0;
  return (
    <span className={cn('num', negative && 'text-danger', className)}>
      {negative ? '−' : ''}
      {formatAmount(Math.abs(value), currency)}
      {(!hideSymbol || unit) && (
        <span className={cn('ml-1 text-[0.85em] font-normal text-ink-3', unitClassName)}>
          {hideSymbol ? '' : CURRENCY_SYMBOL[currency]}
          {unit}
        </span>
      )}
    </span>
  );
}
