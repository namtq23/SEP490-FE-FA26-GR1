import { useState } from 'react';
import { Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePriceTarget } from '../../hooks/use-price-advice';
import type { PriceTargetInput } from '../../services/quotation-price-advice.api';
import { ROUND_STEPS, parseTargetInput, type TargetMode } from '../../utils/price-target-form';

const NOTHING_TO_ADJUST =
  'Không thể tính giá mục tiêu vì các dòng đang dùng giá bán nhập tay hoặc markup riêng.';
const NO_INCLUDED_LINES = 'Không thể tính giá mục tiêu vì báo giá chưa có dòng nào được tính vào giá.';

const REASON: Record<string, string> = {
  BELOW_COST: 'Giá mục tiêu thấp hơn giá vốn, không thể đạt bằng markup.',
  UNREACHABLE: 'Không đạt được dù markup tối đa.',
  NOTHING_TO_ADJUST,
};

const MODES: { value: TargetMode; label: string }[] = [
  { value: 'price', label: 'Giá/khách' },
  { value: 'margin', label: '% lãi gộp' },
  { value: 'round', label: 'Chỉ làm tròn' },
];

/**
 * Giá mục tiêu & làm tròn (UC-Q08): nhập giá/khách hoặc % lãi mong muốn (có thể làm tròn lên bội 1/5/10)
 * → BE chia lại markup chung cho các dòng giá bán tự động, xem trước rồi mới "Áp dụng".
 * `includedCount` / `adjustableCount`: số dòng tính vào giá / số dòng theo markup chung (từ GET /pricing
 * nên tự cập nhật khi sửa bảng). Không có dòng markup chung thì BE không tính được (kể cả chỉ làm tròn)
 * → khoá cả form, không gọi BE.
 */
export function ApiPriceTarget({
  quotationId,
  editable,
  pending,
  money,
  currency,
  includedCount,
  adjustableCount,
  applyMarkup,
}: {
  quotationId: string;
  editable: boolean;
  pending: boolean;
  money: (n: number) => string;
  currency: string;
  includedCount: number;
  adjustableCount: number;
  applyMarkup: (markupPercent: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<TargetMode>('price');
  const [value, setValue] = useState('');
  const [roundTo, setRoundTo] = useState<number | null>(null);
  // Yêu cầu đã bấm "Xem trước"; đổi ô nhập thì bỏ để không hiện phương án của số cũ.
  const [submitted, setSubmitted] = useState<PriceTargetInput | null>(null);
  const locked = adjustableCount === 0;
  const input = parseTargetInput(mode, value, roundTo);
  // Khoá thì tạm dừng truy vấn; mở lại thì tính lại đúng yêu cầu đang hiện trên form.
  const target = usePriceTarget(quotationId, locked ? null : submitted);
  // Tính lại lỗi thì react-query vẫn giữ `data` cũ (của bảng trước khi sửa) → không hiện, không cho áp.
  const plan = !locked && submitted && !target.isError ? target.data : undefined;
  const pct = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  // Markup lưu tới 4 chữ số lẻ: hiện đủ để không "làm tròn" khác với số sẽ áp dụng.
  const markup = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
  const stale = () => setSubmitted(null);

  return (
    <div className="mt-3 border-t border-rule pt-2">
      <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Target aria-hidden className="size-3.5" />
        {open ? 'Ẩn giá mục tiêu' : 'Giá mục tiêu & làm tròn'}
      </Button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          {locked && (
            <p className="text-warning text-caption" role="status">
              {includedCount === 0 ? NO_INCLUDED_LINES : NOTHING_TO_ADJUST}
            </p>
          )}
          <fieldset
            disabled={locked}
            className="m-0 flex min-w-0 flex-wrap items-end gap-2 border-0 p-0"
            aria-label="Giá mục tiêu"
          >
            <fieldset className="flex items-center gap-1" aria-label="Đích cần đạt">
              {MODES.map((m) => (
                <Button
                  key={m.value}
                  type="button"
                  size="sm"
                  variant={mode === m.value ? 'default' : 'outline'}
                  aria-pressed={mode === m.value}
                  onClick={() => {
                    setMode(m.value);
                    stale();
                  }}
                >
                  {m.label}
                </Button>
              ))}
            </fieldset>
            {mode !== 'round' && (
              <label className="flex items-center gap-1.5 text-table text-ink-2">
                {mode === 'price' ? `Giá/khách (${currency})` : '% lãi gộp'}
                <Input
                  className="w-28"
                  inputMode="decimal"
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    stale();
                  }}
                  aria-label={mode === 'price' ? 'Giá mục tiêu mỗi khách' : 'Phần trăm lãi gộp mong muốn'}
                />
              </label>
            )}
            <label className="flex items-center gap-1.5 text-table text-ink-2">
              Làm tròn lên
              <select
                className="h-8 rounded-sm border border-rule bg-paper px-2 text-table"
                value={roundTo ?? ''}
                onChange={(e) => {
                  setRoundTo(e.target.value ? Number(e.target.value) : null);
                  stale();
                }}
                aria-label="Làm tròn giá mỗi khách lên bội số"
              >
                <option value="">Không</option>
                {ROUND_STEPS.map((n) => (
                  <option key={n} value={n}>
                    bội {n} {currency}
                  </option>
                ))}
              </select>
            </label>
            <Button
              size="sm"
              disabled={locked || !input || target.isFetching}
              onClick={() => setSubmitted(input)}
            >
              Xem trước
            </Button>
          </fieldset>
          {!locked && submitted && target.isError && (
            <p className="text-caption text-danger">Chưa tính được giá mục tiêu.</p>
          )}
          {plan && !plan.feasible && (
            <p className="text-warning text-caption" role="status">
              {REASON[plan.reason ?? ''] ?? 'Không tính được.'}
            </p>
          )}
          {plan?.feasible && (
            <div className="rounded-sm border border-rule bg-sheet-2 px-3 py-2" role="status">
              {plan.roundingAdded > 0 && submitted?.targetPricePerPerson !== undefined && (
                <p className="text-table text-ink">
                  Mục tiêu {money(submitted.targetPricePerPerson)} {currency}/khách → Sau làm tròn{' '}
                  <b>
                    {money(plan.requestedPricePerPerson)} {currency}/khách
                  </b>
                </p>
              )}
              <p className="text-table text-ink">
                Markup{' '}
                <b>
                  {markup(plan.current.markupPercent)}% → {markup(plan.proposed.markupPercent)}%
                </b>{' '}
                · lãi gộp {pct(plan.current.marginPct)}% → <b>{pct(plan.proposed.marginPct)}%</b>
              </p>
              <p className="text-caption text-ink-2">
                Giá/khách {money(plan.current.pricePerPerson)} → <b>{money(plan.proposed.pricePerPerson)}</b>{' '}
                {currency}
                {plan.roundingAdded > 0 &&
                  ` (làm tròn lên bội ${plan.roundTo}: +${money(plan.roundingAdded)})`}
              </p>
              {plan.fixedItemCount > 0 && (
                <p className="text-caption text-ink-3">
                  {plan.fixedItemCount} dòng giá nhập tay / markup riêng giữ nguyên; markup chung áp cho{' '}
                  {plan.adjustableItemCount} dòng tự động.
                </p>
              )}
              {plan.warnings.map((w) => (
                <p key={w.code} className="text-warning text-caption">
                  {w.message}
                </p>
              ))}
              {editable && (
                <Button
                  size="sm"
                  className="mt-2"
                  disabled={pending || target.isFetching}
                  onClick={() => {
                    applyMarkup(plan.proposed.markupPercent);
                    setSubmitted(null);
                  }}
                >
                  Áp dụng markup {markup(plan.proposed.markupPercent)}%
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
