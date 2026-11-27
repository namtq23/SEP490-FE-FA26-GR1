import { useEffect, useState } from 'react';
import { FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { HttpError } from '@/lib/http-client';
import { useSaveExchangeRate } from '../../hooks/use-exchange-rates';
import type { ExchangeRatePeriod } from '../../services/exchange-rates.api';
import { validateRateForm, type RateForm, type RateFormErrors } from '../../utils/exchange-rate';

const fromPeriod = (p?: ExchangeRatePeriod): RateForm => ({
  rate: p ? String(p.rate) : '',
  validFrom: p?.validFrom ?? '',
  validTo: p?.validTo ?? '',
  note: p?.note ?? '',
});

/** Thêm / sửa một kỳ tỷ giá (Tổng quản). Trùng khoảng ngày với kỳ khác → BE báo 409, hiện ngay ở ô ngày. */
export function ExchangeRateDialog({
  open,
  period,
  onOpenChange,
}: {
  open: boolean;
  period?: ExchangeRatePeriod;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveExchangeRate();
  const [form, setForm] = useState<RateForm>(() => fromPeriod(period));
  const [errors, setErrors] = useState<RateFormErrors>({});
  useEffect(() => {
    if (!open) return;
    setForm(fromPeriod(period));
    setErrors({});
    save.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ nạp lại khi mở hộp thoại
  }, [open, period]);
  const set = (patch: Partial<RateForm>) => setForm((f) => ({ ...f, ...patch }));
  const conflict =
    save.error instanceof HttpError && save.error.status === 409 ? save.error.message : undefined;

  return (
    <Dialog open={open} onOpenChange={(o) => !save.isPending && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{period ? 'Sửa kỳ tỷ giá' : 'Thêm kỳ tỷ giá'}</DialogTitle>
          <DialogDescription className="sr-only">
            Tỷ giá VND/USD áp cho các báo giá lập trong khoảng ngày này.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const { errors: next, input } = validateRateForm(form);
            setErrors(next);
            if (input) save.mutate({ id: period?.id, input }, { onSuccess: () => onOpenChange(false) });
          }}
        >
          <FormField id="er-rate" label="Tỷ giá (VND / 1 USD)" required error={errors.rate}>
            <Input
              id="er-rate"
              inputMode="decimal"
              autoComplete="off"
              placeholder="vd 25400"
              value={form.rate}
              onChange={(e) => set({ rate: e.target.value })}
              aria-invalid={!!errors.rate || undefined}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="er-from" label="Từ ngày" required error={errors.validFrom ?? conflict}>
              <Input
                id="er-from"
                type="date"
                value={form.validFrom}
                onChange={(e) => set({ validFrom: e.target.value })}
                aria-invalid={!!(errors.validFrom ?? conflict) || undefined}
              />
            </FormField>
            <FormField id="er-to" label="Đến ngày" required error={errors.validTo}>
              <Input
                id="er-to"
                type="date"
                min={form.validFrom || undefined}
                value={form.validTo}
                onChange={(e) => set({ validTo: e.target.value })}
                aria-invalid={!!errors.validTo || undefined}
              />
            </FormField>
          </div>
          <FormField id="er-note" label="Ghi chú" error={undefined}>
            <Input
              id="er-note"
              maxLength={500}
              placeholder="vd Tỷ giá Vietcombank 01/12"
              value={form.note}
              onChange={(e) => set({ note: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => onOpenChange(false)}
            >
              Huỷ
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Đang lưu…' : 'Lưu'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
