import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePriceSuggestions } from '../../hooks/use-price-advice';
import type { ThresholdSuggestion } from '../../services/quotation-price-advice.api';

/**
 * Gợi ý ngưỡng (UC-Q08): thêm 1–3 khách hoặc dời ngày đi ±1–3 ngày để một quy tắc giảm giá/FOC
 * trúng hoặc phụ thu không còn trúng. Chỉ là gợi ý; "Áp dụng" mới sửa thông tin đoàn.
 */
export function ApiPriceSuggestions({
  quotationId,
  editable,
  pending,
  money,
  currency,
  apply,
}: {
  quotationId: string;
  editable: boolean;
  pending: boolean;
  money: (n: number) => string;
  currency: string;
  apply: (change: ThresholdSuggestion['change']) => void;
}) {
  const [open, setOpen] = useState(false);
  const query = usePriceSuggestions(quotationId, open);
  const list = query.data?.suggestions ?? [];
  return (
    <div className="mt-3 border-t border-rule pt-2">
      <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Lightbulb aria-hidden className="size-3.5" />
        {open ? 'Ẩn gợi ý ngưỡng' : 'Gợi ý ngưỡng giá'}
      </Button>
      {open && (
        <div className="mt-2 flex flex-col gap-2" aria-live="polite">
          {query.isLoading && <p className="text-caption text-ink-3">Đang thử các thay đổi nhỏ…</p>}
          {query.isError && <p className="text-caption text-danger">Chưa tính được gợi ý.</p>}
          {query.data && list.length === 0 && (
            <p className="text-caption text-ink-3">
              Không có thay đổi nhỏ nào (thêm 1–3 khách, dời ngày ±1–3 ngày) làm giá/khách rẻ hơn theo quy tắc
              hiện có.
            </p>
          )}
          {list.map((s) => (
            <div
              key={`${s.kind}-${s.title}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-rule px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-table font-semibold text-ink">{s.title}</p>
                <p className="text-caption text-ink-2">{s.detail}</p>
                <p className="text-caption text-ink-3">
                  Giá/khách {money(s.pricePerPerson.from)} →{' '}
                  <b className="text-success">{money(s.pricePerPerson.to)}</b> {currency} · rẻ hơn{' '}
                  {money(s.savingPerPerson)}
                </p>
              </div>
              {editable && (
                <Button size="sm" variant="outline" disabled={pending} onClick={() => apply(s.change)}>
                  Áp dụng
                </Button>
              )}
            </div>
          ))}
          {query.data && <p className="text-caption text-ink-3">{query.data.note}</p>}
        </div>
      )}
    </div>
  );
}
