import { Controller, type UseFormReturn } from 'react-hook-form';
import { errorAt, fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ServiceItemFormValues } from '../../utils/service-item-schema';

export type ServiceForm = UseFormReturn<ServiceItemFormValues>;
type TextKey =
  | 'capacity'
  | 'areaM2'
  | 'standardKm'
  | 'standardHours'
  | 'origin'
  | 'destination'
  | 'minimumGuests'
  | 'visitorCategory'
  | 'serviceLocation'
  | 'standardUsd'
  | 'cuisine'
  | 'venue'
  | 'ticketType'
  | 'publishedPrice'
  | 'countries'
  | 'processingDays'
  | 'airportCode';

/** Ô nhập chữ/số có đơn vị (km, giờ, US$…) của form dịch vụ. */
export function TextInput({
  form,
  name,
  label,
  required,
  hint,
  unit,
  numeric,
}: {
  form: ServiceForm;
  name: TextKey;
  label: string;
  required?: boolean;
  hint?: string;
  unit?: string;
  numeric?: boolean;
}) {
  const id = `svc-${name}`;
  const error = errorAt(form.formState.errors, name);
  return (
    <FormField id={id} label={label} required={required} error={error} hint={hint}>
      <div className="relative">
        <Input
          {...fieldA11y(id, error, hint)}
          {...form.register(name)}
          inputMode={numeric ? 'decimal' : undefined}
          className={unit ? 'pr-12' : undefined}
        />
        {unit && (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-caption text-ink-3">
            {unit}
          </span>
        )}
      </div>
    </FormField>
  );
}

/** Ô chọn (loại ghế, bữa, loại visa) của form dịch vụ. */
export function SelectField({
  form,
  name,
  label,
  options,
}: {
  form: ServiceForm;
  name: 'seats' | 'mealType' | 'visaKind' | 'serviceTier';
  label: string;
  options: { value: string; label: string }[];
}) {
  const id = `svc-${name}`;
  const error = errorAt(form.formState.errors, name);
  return (
    <FormField id={id} label={label} required error={error}>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger ref={field.ref} onBlur={field.onBlur} className="w-full" {...fieldA11y(id, error)}>
              <SelectValue placeholder="Chọn…" />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </FormField>
  );
}
