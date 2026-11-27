import { useEffect } from 'react';
import { Controller } from 'react-hook-form';
import { DatePicker } from '@/components/common/DatePicker';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { QuotationHeaderInput } from '../../services/quotation.types';
import {
  formOutputToHeader,
  segmentDefaultMarkup,
  type QuoteHeaderField,
} from '../../utils/quote-form-schema';
import { HeaderIdentityFields } from './HeaderIdentityFields';
import { PendingChangeDialog } from './PendingChangeDialog';
import { useHeaderForm, type HeaderFormOptions } from './use-header-form';

interface QuoteHeaderFormProps extends HeaderFormOptions {
  partners: string[];
  submitLabel?: string;
  onSubmit?: (header: QuotationHeaderInput) => void | Promise<unknown>;
  onDone?: () => void;
  onCancel?: () => void;
  /** Tạo mới: form hẹp một/hai cột (form-max); sửa tại dải đầu: 4 cột. */
  columns?: 2 | 4;
  onDirtyChange?: (dirty: boolean) => void;
}

/** Thứ tự trường trên màn — lưu còn lỗi thì focus trường lỗi đầu tiên. */
const FIELD_ORDER: QuoteHeaderField[] = [
  'partnerName',
  'partnerCountry',
  'segmentId',
  'tourName',
  'departureDate',
  'days',
  'nights',
  'pax',
  'groupFoc',
  'exchangeRate',
  'markupPct',
];

/** Form thông tin đoàn (QuoteHeaderForm): tạo báo giá, hoặc sửa tại dải đầu Trình tạo (tính lại ngay). */
export function QuoteHeaderForm(props: QuoteHeaderFormProps) {
  const { mode, segments, partners, submitLabel = 'Tạo báo giá' } = props;
  const h = useHeaderForm(props);
  const { form } = h;
  const errors = form.formState.errors;
  const segment = segments.find((s) => s.id === form.watch('segmentId'));
  const markup = form.watch('markupPct');
  const reg = (name: 'tourName' | 'nights' | 'pax' | 'groupFoc' | 'exchangeRate' | 'markupPct') =>
    form.register(name, { onChange: (e) => h.live(name, e.target.value) });

  const dirty = form.formState.isDirty;
  const { onDirtyChange } = props;
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  const submit = form.handleSubmit(
    async (values) => {
      if (mode === 'create') await props.onSubmit?.(formOutputToHeader(values));
      else props.onDone?.();
    },
    (invalid) => {
      const first = FIELD_ORDER.find((f) => invalid[f]);
      if (first) form.setFocus(first);
    },
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      className={cn('grid gap-x-4 gap-y-3 sm:grid-cols-2', props.columns !== 2 && 'xl:grid-cols-4')}
    >
      <HeaderIdentityFields h={h} segments={segments} partners={partners} />
      <FormField
        id="q-tour"
        label="Tên tour"
        required
        error={errors.tourName?.message}
        className="sm:col-span-2"
      >
        <Input
          {...reg('tourName')}
          {...fieldA11y('q-tour', errors.tourName?.message)}
          placeholder="Vd: Hà Nội – Hạ Long 3N2Đ"
        />
      </FormField>
      <FormField id="q-departure" label="Khởi hành" required error={errors.departureDate?.message}>
        <Controller
          control={form.control}
          name="departureDate"
          render={({ field }) => (
            <DatePicker
              {...fieldA11y('q-departure', errors.departureDate?.message)}
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={() => {
                field.onBlur();
                h.commitDate();
              }}
              className="w-full"
            />
          )}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="q-days" label="Số ngày" required error={errors.days?.message}>
          <Input
            inputMode="numeric"
            {...form.register('days', { onChange: (e) => h.changeDays(e.target.value) })}
            {...fieldA11y('q-days', errors.days?.message)}
          />
        </FormField>
        <FormField id="q-nights" label="Số đêm" error={errors.nights?.message}>
          <Input inputMode="numeric" {...reg('nights')} {...fieldA11y('q-nights', errors.nights?.message)} />
        </FormField>
      </div>
      <FormField id="q-pax" label="Số khách trả tiền (pax)" required error={errors.pax?.message}>
        <Input inputMode="numeric" {...reg('pax')} {...fieldA11y('q-pax', errors.pax?.message)} />
      </FormField>
      <FormField
        id="q-foc"
        label="FOC đoàn"
        error={errors.groupFoc?.message}
        hint="Trưởng đoàn, hướng dẫn đi kèm"
      >
        <Input
          inputMode="numeric"
          {...reg('groupFoc')}
          {...fieldA11y('q-foc', errors.groupFoc?.message, true)}
        />
      </FormField>
      {/* Tỷ giá chốt lúc lập báo giá theo Cấu hình › Tỷ giá (Tổng quản) — seller không sửa. */}
      <FormField id="q-rate" label="Tỷ giá (₫/US$)" error={errors.exchangeRate?.message}>
        <Input
          inputMode="numeric"
          readOnly
          tabIndex={-1}
          className="bg-sheet-2"
          {...reg('exchangeRate')}
          {...fieldA11y('q-rate', errors.exchangeRate?.message)}
        />
      </FormField>
      <FormField
        id="q-markup"
        label="Markup mặc định (%)"
        required
        error={errors.markupPct?.message}
        hint={
          segment &&
          (markup.replace(',', '.') === String(segmentDefaultMarkup(segment))
            ? 'theo phân khúc'
            : 'đã sửa tay')
        }
      >
        <Input
          inputMode="decimal"
          {...reg('markupPct')}
          {...fieldA11y('q-markup', errors.markupPct?.message, segment)}
        />
      </FormField>
      <div
        className={cn(
          'flex flex-wrap items-center gap-3 sm:col-span-2',
          props.columns !== 2 && 'xl:col-span-4',
        )}
      >
        <Controller
          control={form.control}
          name="noShopping"
          render={({ field }) => (
            <label className="inline-flex items-center gap-2 text-body">
              <Switch
                checked={field.value}
                onCheckedChange={(v) => {
                  field.onChange(v);
                  h.live('noShopping', v);
                }}
              />
              No-shopping (tour không điểm mua sắm)
            </label>
          )}
        />
        <div className="ml-auto flex gap-2">
          {props.onCancel && (
            <Button type="button" variant="outline" onClick={props.onCancel}>
              Huỷ
            </Button>
          )}
          <Button
            type="submit"
            variant={mode === 'edit' ? 'outline' : 'default'}
            disabled={form.formState.isSubmitting}
          >
            {mode === 'edit' ? 'Xong' : submitLabel}
          </Button>
        </div>
      </div>
      <PendingChangeDialog h={h} segments={segments} itemCount={props.itemDays?.length ?? 0} />
    </form>
  );
}
