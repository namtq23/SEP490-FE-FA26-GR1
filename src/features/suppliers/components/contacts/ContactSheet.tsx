import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { errorAt, fieldA11y, FormField, useResetOnOpen } from '@/components/common/Form';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSaveContacts } from '../../hooks/use-suppliers';
import type { Supplier, SupplierContact } from '../../services/supplier.types';
import {
  contactSchema,
  toContactInput,
  toContactValues,
  type ContactFormValues,
} from '../../utils/supplier-schemas';

interface ContactSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: Supplier;
  /** Sửa liên hệ; bỏ trống = thêm mới. */
  contact?: SupplierContact;
}

type TextKey = Exclude<keyof ContactFormValues, 'isPrimary'>;

/** Thêm / sửa một liên hệ (tên, chức vụ, điện thoại, email, Zalo, WeChat — cần ít nhất 1 kênh). */
export function ContactSheet({ open, onOpenChange, supplier, contact }: ContactSheetProps) {
  const save = useSaveContacts();
  const initial = toContactValues(contact ?? { isPrimary: supplier.contacts.length === 0 });
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: 'onTouched',
    defaultValues: initial,
  });
  useResetOnOpen(form, open, initial, contact?.id);
  const { register, formState, control } = form;
  const text = (
    name: TextKey,
    label: string,
    opts: { required?: boolean; hint?: string; type?: string; inputMode?: 'tel' | 'email' } = {},
  ) => {
    const id = `contact-${name}`;
    const error = errorAt(formState.errors, name);
    return (
      <FormField id={id} label={label} required={opts.required} error={error} hint={opts.hint}>
        <Input
          {...fieldA11y(id, error, opts.hint)}
          {...register(name)}
          type={opts.type}
          inputMode={opts.inputMode}
        />
      </FormField>
    );
  };

  const submit = form.handleSubmit((values) => {
    const next = toContactInput(values);
    const others = supplier.contacts
      .filter((c) => c.id !== contact?.id)
      .map(({ id: _id, ...c }) => ({ ...c, isPrimary: next.isPrimary ? false : c.isPrimary }));
    const list = contact
      ? supplier.contacts.map(({ id, ...c }) =>
          id === contact.id ? next : { ...c, isPrimary: next.isPrimary ? false : c.isPrimary },
        )
      : [...others, next];
    save.mutate({ supplierId: supplier.id, contacts: list }, { onSuccess: () => onOpenChange(false) });
  });

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? `Sửa liên hệ ${contact.name}` : 'Thêm liên hệ'}
      description={`${supplier.name} · cần ít nhất 1 kênh liên lạc`}
      dirty={formState.isDirty}
      submitting={save.isPending}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {text('name', 'Tên người liên hệ', { required: true })}
        {text('title', 'Chức vụ', { hint: 'vd Điều hành, Sales Manager' })}
        {text('phone', 'Điện thoại', { inputMode: 'tel' })}
        {text('email', 'Email', { type: 'email', inputMode: 'email' })}
        {text('zalo', 'Zalo', { hint: 'Số điện thoại Zalo' })}
        {text('wechat', 'WeChat', { hint: 'WeChat ID' })}
        <div className="flex items-center gap-2 sm:col-span-2">
          <Controller
            control={control}
            name="isPrimary"
            render={({ field }) => (
              <Checkbox
                id="contact-primary"
                checked={field.value}
                onCheckedChange={(v) => field.onChange(v === true)}
              />
            )}
          />
          <Label htmlFor="contact-primary" className="text-table text-ink">
            Liên hệ chính (hiện ở tab Tổng quan)
          </Label>
        </div>
      </div>
    </EditSheet>
  );
}
