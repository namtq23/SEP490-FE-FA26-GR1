import type { ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { FormField, errorAt, fieldA11y } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CountryPicker } from './CountryPicker';
import { GuestPhotoSlot } from './GuestPhotoFields';
import { stepField, type StepFieldKey } from './evisa-fields';
import { pathOf, type GuestFormValues } from './evisa-form';
import { selectClass } from './evisa-input-styles';
import { datalists } from './evisa-options';
import { toLatinUpper, toPassportNo } from './evisa-schema';

const fieldId = (key: StepFieldKey) => `evisa-${key}`;
const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** Một ô của hồ sơ e-visa, vẽ theo cấu hình `stepField` (nhãn, bắt buộc, kiểu ô, gợi ý). */
export function EvisaFieldInput({
  name,
  groupId,
  disabled,
  onBusyChange,
}: {
  name: StepFieldKey;
  groupId: number;
  disabled?: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const { register, control, setValue, getValues, formState } = useFormContext<GuestFormValues>();
  const field = stepField(name);
  const path = pathOf(name);
  const id = fieldId(name);
  const error = errorAt(formState.errors, path);
  const a11y = fieldA11y(id, error, field.hint);
  const wide = field.type === 'textarea' || name === 'portraitDocumentId' || name === 'passportDocumentId';
  const transform = field.kind === 'latin' ? toLatinUpper : field.kind === 'passportNo' ? toPassportNo : null;

  let control_: ReactNode;
  if (name === 'portraitDocumentId' || name === 'passportDocumentId')
    control_ = (
      <Controller
        control={control}
        name={path}
        render={({ field: f }) => (
          <GuestPhotoSlot
            id={id}
            slot={name}
            groupId={groupId}
            value={(f.value as number | null) ?? null}
            onChange={(v) => {
              f.onChange(v);
              f.onBlur();
            }}
            disabled={disabled}
            invalid={!!error}
            describedBy={a11y['aria-describedby']}
            onBusyChange={onBusyChange}
          />
        )}
      />
    );
  else if (field.kind === 'country')
    control_ = (
      <Controller
        control={control}
        name={path}
        render={({ field: f }) => (
          <CountryPicker
            id={id}
            value={String(f.value ?? '')}
            onChange={f.onChange}
            onBlur={f.onBlur}
            disabled={disabled}
            invalid={!!error}
            describedBy={a11y['aria-describedby']}
          />
        )}
      />
    );
  else if (field.options)
    control_ = (
      <select {...a11y} {...register(path)} disabled={disabled} className={selectClass}>
        <option value="">Chưa có thông tin</option>
        {field.options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    );
  else if (field.type === 'textarea')
    control_ = <Textarea {...a11y} {...register(path)} rows={2} maxLength={2000} disabled={disabled} />;
  else {
    const reg = register(path);
    const current = String(getValues(path) ?? '');
    // Giá trị cũ gõ tay không đúng dạng ngày giờ → giữ ô chữ để không mất dữ liệu.
    const type =
      field.kind === 'datetime'
        ? !current || DATETIME.test(current)
          ? 'datetime-local'
          : 'text'
        : field.type === 'number'
          ? 'text'
          : (field.type ?? 'text');
    control_ = (
      <Input
        {...a11y}
        {...reg}
        type={type}
        list={field.kind && field.kind in datalists ? `evisa-list-${field.kind}` : undefined}
        inputMode={field.type === 'number' ? 'decimal' : field.type === 'tel' ? 'tel' : undefined}
        autoComplete="off"
        maxLength={field.type === 'date' ? undefined : 250}
        disabled={disabled}
        className={cn(transform && 'uppercase placeholder:normal-case')}
        onBlur={(e) => {
          if (transform) {
            const next = transform(e.target.value);
            if (next !== e.target.value) setValue(path, next, { shouldDirty: true });
          }
          return reg.onBlur(e);
        }}
      />
    );
  }
  return (
    <FormField
      id={id}
      label={field.label}
      required={field.required}
      error={error}
      hint={field.hint}
      className={cn(wide && 'sm:col-span-2')}
    >
      {control_}
    </FormField>
  );
}

/** Danh sách gợi ý (tỉnh, cửa khẩu, mục đích, loại hộ chiếu) cho các ô có `list=evisa-list-*`. */
export function EvisaDatalists() {
  return (
    <>
      {Object.entries(datalists).map(([kind, options]) => (
        <datalist key={kind} id={`evisa-list-${kind}`}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      ))}
    </>
  );
}
