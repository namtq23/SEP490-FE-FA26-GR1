import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { RuleFormValues } from './rule-form';

interface AdjustmentFieldsProps {
  form: UseFormReturn<RuleFormValues>;
  disabled?: boolean;
}

const BASIS_UNIT = (types: string[]) =>
  types.length === 1 && types[0] === 'hotel'
    ? 'phòng'
    : types.length === 1 && types[0] === 'visa'
      ? 'khách'
      : 'đơn vị';

/** Giá trị điều chỉnh theo loại: % / số tiền (Phụ thu, Giảm giá) · FOC n+1 · markup % · min-stay · sàn lãi gộp. */
export function AdjustmentFields({ form, disabled }: AdjustmentFieldsProps) {
  const { errors } = form.formState;
  const [kind, mode, serviceTypes, currency] = useWatch({
    control: form.control,
    name: ['kind', 'valueMode', 'serviceTypes', 'currency'],
  });
  const unit = BASIS_UNIT(serviceTypes);

  if (kind === 'foc') {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          labelStyle="caps"
          id="rule-foc-paid"
          label="Trả tiền (n)"
          required
          error={errors.focPaid?.message}
          hint={`Mỗi n ${unit} trả tiền`}
        >
          <Input
            inputMode="numeric"
            disabled={disabled}
            {...fieldA11y('rule-foc-paid', errors.focPaid?.message, true)}
            {...form.register('focPaid')}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="rule-foc-free"
          label="Miễn phí (+1)"
          required
          error={errors.focFree?.message}
          hint="FOC 15+1 = trả 15 tặng 1"
        >
          <Input
            inputMode="numeric"
            disabled={disabled}
            {...fieldA11y('rule-foc-free', errors.focFree?.message, true)}
            {...form.register('focFree')}
          />
        </FormField>
      </div>
    );
  }
  if (kind === 'min_stay') {
    return (
      <FormField
        labelStyle="caps"
        id="rule-min"
        label="Số đêm tối thiểu"
        required
        error={errors.minNights?.message}
        hint="Báo giá đặt ít đêm hơn sẽ có cảnh báo"
      >
        <Input
          inputMode="numeric"
          className="w-32"
          disabled={disabled}
          {...fieldA11y('rule-min', errors.minNights?.message, true)}
          {...form.register('minNights')}
        />
      </FormField>
    );
  }
  const percentOnly = kind === 'markup' || kind === 'margin_floor';
  const sign = kind === 'discount' ? '−' : kind === 'surcharge' ? '+' : '';
  const suffix = percentOnly || mode === 'percent' ? '%' : currency === 'USD' ? 'US$' : '₫';
  const label = kind === 'markup' ? 'Markup' : kind === 'margin_floor' ? 'Sàn lãi gộp' : 'Giá trị điều chỉnh';
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        labelStyle="caps"
        id="rule-amount"
        label={label}
        required
        error={errors.amount?.message}
        hint={kind === 'margin_floor' ? 'Lãi gộp / doanh thu tối thiểu của báo giá' : undefined}
      >
        <div className="flex items-center rounded-xl border border-rule-strong bg-sheet shadow-card focus-within:border-ring">
          {sign && <span className="pl-3 text-table text-ink-2">{sign}</span>}
          <Input
            inputMode="decimal"
            disabled={disabled}
            className="border-0 shadow-none focus-visible:ring-0"
            {...fieldA11y('rule-amount', errors.amount?.message, kind === 'margin_floor')}
            {...form.register('amount')}
          />
          <span className="pr-3 text-table text-ink-3">{suffix}</span>
        </div>
      </FormField>
      {!percentOnly && (
        <FormField labelStyle="caps" id="rule-basis" label="Cơ sở tính">
          <div className="flex gap-2">
            <Controller
              control={form.control}
              name="valueMode"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                  <SelectTrigger id="rule-basis" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">% trên giá {unit === 'phòng' ? 'phòng' : 'vốn'}</SelectItem>
                    <SelectItem value="amount">Số tiền / {unit}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {mode === 'amount' && (
              <Controller
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                    <SelectTrigger className="w-28" aria-label="Tiền tệ">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VND">VND</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </div>
        </FormField>
      )}
    </div>
  );
}
