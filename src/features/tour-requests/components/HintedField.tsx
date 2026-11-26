import type { ReactNode } from 'react';
import type { FieldHint } from '../utils/tour-request-ai';
import s from './TourRequestUi.module.css';

/**
 * Ô form có gợi ý của trợ lý: độ tin cậy thấp thì tô vàng; rê chuột (hoặc focus) thấy đoạn trích văn bản gốc.
 * Không có gợi ý thì hiển thị như ô bình thường.
 */
export function HintedField({
  label,
  hint,
  children,
  as = 'label',
}: {
  label: string;
  hint?: FieldHint;
  children: ReactNode;
  /** `div` khi bên trong là picker có nhãn riêng (không lồng label). */
  as?: 'label' | 'div';
}) {
  const Tag = as;
  const title = hint?.evidence ? `Trích từ văn bản: “${hint.evidence}”` : undefined;
  return (
    <Tag className={`${s.field} ${hint?.low ? s.low : ''}`} title={title} data-low={hint?.low || undefined}>
      <span>
        {label}
        {hint?.low && <em className={s.lowTag}> · kiểm lại</em>}
      </span>
      {children}
    </Tag>
  );
}
