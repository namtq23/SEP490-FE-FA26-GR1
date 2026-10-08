import type { UseFormReturn } from 'react-hook-form';
import { errorAt, fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import type { SupplierFormValues } from '../../utils/supplier-schemas';

/** Khối "Liên hệ chính" (tuỳ chọn) khi thêm NCC — cần tên và ít nhất 1 kênh nếu có nhập. */
export function ContactFields({ form }: { form: UseFormReturn<SupplierFormValues> }) {
  const { register, formState } = form;
  const err = (path: string) => errorAt(formState.errors, path);
  const field = (
    name: 'name' | 'title' | 'phone' | 'email' | 'zalo' | 'wechat',
    label: string,
    extra: { type?: string; inputMode?: 'tel' | 'email'; hint?: string } = {},
  ) => {
    const id = `sup-contact-${name}`;
    const error = err(`contact.${name}`);
    return (
      <FormField id={id} label={label} error={error} hint={extra.hint}>
        <Input
          {...fieldA11y(id, error, extra.hint)}
          {...register(`contact.${name}`)}
          type={extra.type}
          inputMode={extra.inputMode}
        />
      </FormField>
    );
  };
  return (
    <fieldset className="mt-6 grid gap-4 border-t border-rule pt-5 sm:grid-cols-2">
      <legend className="float-left mb-1 w-full font-serif text-section text-ink sm:col-span-2">
        Liên hệ chính{' '}
        <span className="font-sans text-caption font-normal text-ink-3">(tuỳ chọn · cần ít nhất 1 kênh)</span>
      </legend>
      {field('name', 'Tên người liên hệ')}
      {field('title', 'Chức vụ', { hint: 'vd Điều hành, Sales Manager' })}
      {field('phone', 'Điện thoại', { inputMode: 'tel' })}
      {field('email', 'Email', { type: 'email', inputMode: 'email' })}
      {field('zalo', 'Zalo', { hint: 'Số điện thoại Zalo' })}
      {field('wechat', 'WeChat', { hint: 'WeChat ID' })}
    </fieldset>
  );
}
