import { CircleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatAmount, formatNumber } from '@/lib/format';
import type { Currency, ServiceType } from '@/types/common';
import { formatFocPolicy, parseFocPolicy } from '@/features/quotes/utils/foc';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { PriceCell, PriceCellPatch } from '../../services/price-sheet.types';
import { parsePriceText } from '../../utils/matrix-clipboard';

type PriceKey = 'commonPrice' | 'offerPrice' | 'singleSupplement' | 'extraKmPrice';
type FieldKey = PriceKey | 'focPolicy';

const FIELDS: Record<ServiceType, FieldKey[]> = {
  hotel: ['commonPrice', 'offerPrice', 'singleSupplement', 'focPolicy'],
  vehicle: ['commonPrice', 'offerPrice', 'extraKmPrice'],
  restaurant: ['commonPrice', 'offerPrice', 'focPolicy'],
  attraction: ['commonPrice', 'offerPrice', 'focPolicy'],
  visa: ['commonPrice', 'offerPrice'],
};

const LABELS: Record<FieldKey, string> = {
  commonPrice: 'Giá chung',
  offerPrice: 'Giá offer',
  singleSupplement: 'Phụ thu phòng đơn',
  extraKmPrice: 'Giá km phát sinh',
  focPolicy: 'FOC nhà cung cấp',
};

interface CellDetailFormProps {
  item: ServiceItem;
  cell?: PriceCell;
  currency: Currency;
  previous?: { seasonName: string; net: number | null };
  readOnly: boolean;
  onCancel: () => void;
  onSave: (patch: Omit<PriceCellPatch, 'serviceItemId' | 'segmentId'>, next: boolean) => void;
}

export function CellDetailForm({
  item,
  cell,
  currency,
  previous,
  readOnly,
  onCancel,
  onSave,
}: CellDetailFormProps) {
  const fields = FIELDS[item.type];
  const initial = (f: FieldKey) =>
    f === 'focPolicy'
      ? formatFocPolicy(cell?.focPolicy, item.type)
      : cell?.[f] != null
        ? formatAmount(cell[f] as number, currency)
        : '';
  const [values, setValues] = useState<Record<FieldKey, string>>(
    () => Object.fromEntries(fields.map((f) => [f, initial(f)])) as Record<FieldKey, string>,
  );
  const [note, setNote] = useState(cell?.note ?? '');
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const check = (f: FieldKey, text: string): { value: unknown; error?: string } => {
    if (text.trim() === '') return { value: null };
    if (f === 'focPolicy') {
      const foc = parseFocPolicy(text);
      return foc
        ? { value: foc }
        : { value: null, error: item.type === 'restaurant' ? 'Nhập dạng 1/15' : 'Nhập dạng 15+1' };
    }
    const parsed = parsePriceText(text, currency);
    return parsed.ok ? { value: parsed.value } : { value: null, error: parsed.message };
  };

  const common = check('commonPrice', values.commonPrice ?? '').value as number | null;
  const offer = check('offerPrice', values.offerPrice ?? '').value as number | null;
  const offerAbove = common && offer && offer > common ? ((offer - common) / common) * 100 : null;

  const submit = (next: boolean) => {
    const results = fields.map((f) => [f, check(f, values[f] ?? '')] as const);
    const nextErrors = Object.fromEntries(results.filter(([, r]) => r.error).map(([f, r]) => [f, r.error]));
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document.getElementById(`cell-field-${Object.keys(nextErrors)[0]}`)?.focus();
      return;
    }
    onSave({ ...Object.fromEntries(results.map(([f, r]) => [f, r.value])), note: note.trim() }, next);
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        submit(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !readOnly) {
          e.preventDefault();
          submit(true);
        }
      }}
    >
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <p className="text-caption text-ink-3">
          Tiền tệ: {currency} (theo bảng giá)
          {previous &&
            previous.net !== null &&
            ` · ${previous.seasonName}: ${formatAmount(previous.net, currency)}`}
        </p>
        {fields.map((f) => (
          <div key={f} className="flex flex-col gap-1.5">
            <Label htmlFor={`cell-field-${f}`}>{LABELS[f]}</Label>
            <Input
              id={`cell-field-${f}`}
              value={values[f] ?? ''}
              disabled={readOnly}
              inputMode={f === 'focPolicy' ? 'text' : 'decimal'}
              placeholder={f === 'focPolicy' ? (item.type === 'restaurant' ? '1/15' : '15+1') : undefined}
              aria-invalid={!!errors[f]}
              aria-describedby={errors[f] ? `cell-field-${f}-error` : undefined}
              className="text-right tabular-nums"
              onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
              onBlur={(e) => setErrors((er) => ({ ...er, [f]: check(f, e.target.value).error }))}
            />
            {errors[f] && (
              <p id={`cell-field-${f}-error`} className="text-caption text-danger">
                {errors[f]}
              </p>
            )}
            {f === 'offerPrice' && offerAbove !== null && (
              <p className="inline-flex items-center gap-1 text-caption text-gold-ink" role="status">
                <CircleAlert aria-hidden className="size-3.5 text-gold" />
                Offer cao hơn giá chung {formatNumber(offerAbove, 0)}% — Màn duyệt sẽ gắn cờ ô này
              </p>
            )}
          </div>
        ))}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cell-field-note">Ghi chú</Label>
          <Textarea
            id="cell-field-note"
            value={note}
            disabled={readOnly}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-rule-strong p-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          {readOnly ? 'Đóng' : 'Huỷ'}
        </Button>
        {!readOnly && <Button type="submit">Lưu</Button>}
      </div>
    </form>
  );
}
