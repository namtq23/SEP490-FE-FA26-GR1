import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { EditSheet } from '@/components/common/EditSheet';
import { errorAt, fieldA11y, FormField, useResetOnOpen } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ServiceType } from '@/types/common';
import { useRegions, useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useSaveSupplier } from '../../hooks/use-suppliers';
import type { Supplier } from '../../services/supplier.types';
import {
  suggestSupplierCode,
  supplierSchema,
  toSupplierInput,
  toSupplierValues,
  type SupplierFormValues,
} from '../../utils/supplier-schemas';
import { ContactFields } from './ContactFields';
import { SupplierSelectFields } from './SupplierSelectFields';

interface SupplierFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Loại được chọn (bộ phận của người dùng); null = mọi loại. */
  allowedTypes: ServiceType[] | null;
  /** Sửa NCC; bỏ trống = thêm mới. */
  supplier?: Supplier;
  /** Mã đang dùng, để gợi ý mã không trùng. */
  existingCodes?: string[];
}

function uniqueCode(base: string, taken: Set<string>): string {
  if (!base || !taken.has(base)) return base;
  for (let i = 2; i < 100; i += 1) if (!taken.has(`${base}${i}`)) return `${base}${i}`;
  return base;
}

/** "Thêm nhà cung cấp" / "Sửa thông tin" (EXPERIENCE › SupplierForm). Lưu xong mở Hồ sơ NCC. */
export function SupplierFormSheet({
  open,
  onOpenChange,
  allowedTypes,
  supplier,
  existingCodes = [],
}: SupplierFormSheetProps) {
  const navigate = useNavigate();
  const regions = useRegions();
  const tiers = useStarTiers();
  const save = useSaveSupplier();
  const codeTouched = useRef(!!supplier);
  const taken = useMemo(
    () => new Set(existingCodes.filter((c) => c !== supplier?.code)),
    [existingCodes, supplier?.code],
  );
  const schema = useMemo(() => supplierSchema(allowedTypes), [allowedTypes]);
  const initial = toSupplierValues(supplier, { type: allowedTypes?.[0] ?? 'hotel' });
  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: initial,
  });
  useResetOnOpen(form, open, initial, supplier?.id, () => (codeTouched.current = !!supplier));
  const { register, handleSubmit, formState, setValue } = form;
  const err = (path: string) => errorAt(formState.errors, path);
  const nameField = register('name', {
    onChange: (e) => {
      if (!codeTouched.current)
        setValue('code', uniqueCode(suggestSupplierCode(e.target.value), taken), { shouldDirty: true });
    },
  });
  const codeField = register('code', {
    onChange: () => (codeTouched.current = true),
    setValueAs: (v: string) => v.toUpperCase(),
  });

  const submit = handleSubmit((values) =>
    save.mutate(
      { id: supplier?.id, input: toSupplierInput(values, supplier) },
      {
        onSuccess: (saved) => {
          onOpenChange(false);
          if (!supplier) navigate(`/suppliers/${saved.id}`);
        },
      },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={supplier ? 'Sửa thông tin nhà cung cấp' : 'Thêm nhà cung cấp'}
      description={supplier ? supplier.name : 'Lưu xong sẽ mở hồ sơ để thêm hợp đồng, dịch vụ và bảng giá.'}
      dirty={formState.isDirty}
      submitting={save.isPending}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="sup-name"
          label="Tên nhà cung cấp"
          required
          error={err('name')}
          className="sm:col-span-2"
        >
          <Input {...fieldA11y('sup-name', err('name'))} {...nameField} autoComplete="off" />
        </FormField>
        <FormField id="sup-name-zh" label="Tên tiếng Trung" error={err('nameZh')} hint="Dùng cho bản in 中文">
          <Input {...fieldA11y('sup-name-zh', err('nameZh'), true)} {...register('nameZh')} lang="zh" />
        </FormField>
        <FormField
          id="sup-code"
          label="Mã NCC"
          required
          error={err('code')}
          hint="Tự gợi ý từ tên; dùng trong mã HĐ và Excel"
        >
          <Input
            {...fieldA11y('sup-code', err('code'), true)}
            {...codeField}
            className="font-mono uppercase"
          />
        </FormField>
        <SupplierSelectFields
          form={form}
          allowedTypes={allowedTypes}
          regions={regions.data ?? []}
          starTiers={tiers.data ?? []}
          lockType={!!supplier}
        />
        <FormField id="sup-tax" label="Mã số thuế" error={err('taxCode')} hint="10 số, chi nhánh thêm -3 số">
          <Input
            {...fieldA11y('sup-tax', err('taxCode'), true)}
            {...register('taxCode')}
            inputMode="numeric"
          />
        </FormField>
        <FormField id="sup-address" label="Địa chỉ" required error={err('address')} className="sm:col-span-2">
          <Input {...fieldA11y('sup-address', err('address'))} {...register('address')} />
        </FormField>
        <FormField id="sup-note" label="Ghi chú" error={err('note')} className="sm:col-span-2">
          <Textarea {...fieldA11y('sup-note', err('note'))} {...register('note')} rows={2} />
        </FormField>
      </div>
      {!supplier && <ContactFields form={form} />}
    </EditSheet>
  );
}
