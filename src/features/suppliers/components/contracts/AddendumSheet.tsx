import { zodResolver } from '@hookform/resolvers/zod';
import { FilePlus2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { DatePicker } from '@/components/common/DatePicker';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useContractKinds } from '@/features/settings/hooks/use-catalog';
import { useSaveAddendum } from '../../hooks/use-suppliers';
import type { ContractAddendum } from '../../services/contract.types';
import type { ContractView } from '../../services/supplier-view.types';
import {
  addendumFormValues,
  addendumSchema,
  suggestAddendumNumber,
  toAddendumInput,
  type AddendumFormOutput,
  type AddendumFormValues,
} from './addendum-form';

interface AddendumSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contract: ContractView;
  /** Bỏ trống = thêm đợt mới (version kế tiếp do BE đánh). */
  addendum?: ContractAddendum;
  /** Số phụ lục đã có của HĐ — chỉ dùng để gợi ý số phụ lục mới. */
  existingCount: number;
}

/**
 * Sheet thêm/sửa phụ lục HĐ. Thêm mới không tạo HĐ riêng: phụ lục gắn thẳng vào HĐ nguyên tắc và
 * version được đánh tiếp trong cùng loại, bản trước đó chuyển sang "đã thay thế".
 */
export function AddendumSheet({
  open,
  onOpenChange,
  contract,
  addendum,
  existingCount,
}: AddendumSheetProps) {
  const schema = useMemo(() => addendumSchema(contract), [contract]);
  const fallback = useMemo(
    () => ({
      number: suggestAddendumNumber(existingCount),
      validFrom: contract.validFrom,
      validTo: contract.validTo,
    }),
    [existingCount, contract.validFrom, contract.validTo],
  );
  const form = useForm<AddendumFormValues, unknown, AddendumFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: addendumFormValues(addendum, fallback),
    mode: 'onTouched',
  });
  const save = useSaveAddendum();
  const { errors, isDirty } = form.formState;
  // Chỉ loại có `isAddendum` dùng được cho phụ lục; loại đã khoá vẫn giữ nếu phụ lục đang dùng.
  const kinds = (useContractKinds().data ?? []).filter(
    (k) => k.isAddendum && (!k.disabled || k.code === addendum?.kind),
  );

  useEffect(() => {
    if (open) form.reset(addendumFormValues(addendum, fallback));
  }, [open, addendum, fallback, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { contractId: contract.id, id: addendum?.id, input: toAddendumInput(values) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={addendum ? `Sửa phụ lục ${addendum.number} (v${addendum.version})` : 'Thêm phụ lục offer'}
      description={`Gắn vào HĐ ${contract.code} · hiệu lực ${contract.validFrom} – ${contract.validTo}. Đợt mới được đánh version kế tiếp để so sánh với đợt trước.`}
      icon={FilePlus2}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField labelStyle="caps" id="ad-number" label="Số phụ lục" required error={errors.number?.message}>
          <Input
            {...fieldA11y('ad-number', errors.number?.message)}
            {...form.register('number')}
            className="font-mono"
            placeholder="PL-01"
          />
        </FormField>
        <FormField labelStyle="caps" id="ad-kind" label="Loại phụ lục" required error={errors.kind?.message}>
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full" {...fieldA11y('ad-kind', errors.kind?.message)}>
                  <SelectValue placeholder="Chọn loại phụ lục" />
                </SelectTrigger>
                <SelectContent>
                  {kinds.map((k) => (
                    <SelectItem key={k.code} value={k.code}>
                      <span className="grid gap-0.5">
                        <span>{k.name}</span>
                        {k.description && <span className="text-caption text-ink-3">{k.description}</span>}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField labelStyle="caps" id="ad-from" label="Áp dụng từ" required error={errors.validFrom?.message}>
          <Controller
            control={form.control}
            name="validFrom"
            rules={{ deps: ['validTo'] }}
            render={({ field }) => (
              <DatePicker
                {...fieldA11y('ad-from', errors.validFrom?.message)}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                className="w-full"
              />
            )}
          />
        </FormField>
        <FormField labelStyle="caps" id="ad-to" label="Áp dụng đến" required error={errors.validTo?.message}>
          <Controller
            control={form.control}
            name="validTo"
            render={({ field }) => (
              <DatePicker
                {...fieldA11y('ad-to', errors.validTo?.message)}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                className="w-full"
              />
            )}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="ad-note"
          label="Ghi chú"
          error={errors.note?.message}
          className="sm:col-span-2"
          hint="vd “Đợt chào giá mùa 2026–27, giảm 8% so với đợt trước”."
        >
          <Textarea
            {...fieldA11y('ad-note', errors.note?.message)}
            {...form.register('note')}
            rows={2}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
