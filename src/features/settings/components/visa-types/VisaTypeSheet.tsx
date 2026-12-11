import { zodResolver } from '@hookform/resolvers/zod';
import { Stamp } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSaveVisaType } from '../../hooks/use-visa-types';
import type { VisaTypeItem } from '../../services/visa-types.api';
import {
  toVisaTypeInput,
  visaTypeFormValues,
  visaTypeSchema,
  type VisaTypeFormOutput,
  type VisaTypeFormValues,
} from './visa-type-form';

interface VisaTypeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type?: VisaTypeItem;
  types: VisaTypeItem[];
}

/** Sheet thêm/sửa loại visa (Cấu hình › Loại visa). */
export function VisaTypeSheet({ open, onOpenChange, type, types }: VisaTypeSheetProps) {
  const schema = useMemo(() => visaTypeSchema(types, type), [types, type]);
  const form = useForm<VisaTypeFormValues, unknown, VisaTypeFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: visaTypeFormValues(type),
    mode: 'onTouched',
  });
  const save = useSaveVisaType();
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) form.reset(visaTypeFormValues(type));
  }, [open, type, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate({ id: type?.id, input: toVisaTypeInput(values) }, { onSuccess: () => onOpenChange(false) }),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={type ? `Sửa loại ${type.name}` : 'Thêm loại visa'}
      description="Loại visa dùng khi tạo dịch vụ visa của NCC, vd Công văn nhập cảnh, Thị thực điện tử (eVisa)."
      icon={Stamp}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField labelStyle="caps" id="visa-type-code" label="Mã" required error={errors.code?.message}>
          <Input
            {...fieldA11y('visa-type-code', errors.code?.message)}
            {...form.register('code')}
            className="font-mono uppercase"
            placeholder="APPROVAL_LETTER"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="visa-type-name"
          label="Tên hiển thị"
          required
          error={errors.name?.message}
        >
          <Input
            {...fieldA11y('visa-type-name', errors.name?.message)}
            {...form.register('name')}
            placeholder="Công văn nhập cảnh"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="visa-type-description"
          label="Mô tả"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            {...fieldA11y('visa-type-description', errors.description?.message)}
            {...form.register('description')}
            rows={2}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
