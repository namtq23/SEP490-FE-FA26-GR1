import { zodResolver } from '@hookform/resolvers/zod';
import { FileText } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useSaveContractKind } from '../../hooks/use-catalog';
import type { ContractKindItem } from '../../services/catalog.types';
import {
  contractKindFormValues,
  contractKindSchema,
  toContractKindInput,
  type ContractKindFormOutput,
  type ContractKindFormValues,
} from './contract-kind-form';

interface ContractKindSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind?: ContractKindItem;
  kinds: ContractKindItem[];
}

const USED_FOR: { value: 'standalone' | 'addendum'; label: string }[] = [
  { value: 'standalone', label: 'Hợp đồng độc lập' },
  { value: 'addendum', label: 'Phụ lục (gắn vào HĐ chính)' },
];

/** Sheet thêm/sửa loại hợp đồng (Cấu hình › Loại hợp đồng). */
export function ContractKindSheet({ open, onOpenChange, kind, kinds }: ContractKindSheetProps) {
  const schema = useMemo(() => contractKindSchema(kinds, kind), [kinds, kind]);
  const form = useForm<ContractKindFormValues, unknown, ContractKindFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: contractKindFormValues(kind),
    mode: 'onTouched',
  });
  const save = useSaveContractKind();
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) form.reset(contractKindFormValues(kind));
  }, [open, kind, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: kind?.id, input: toContractKindInput(values) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={kind ? `Sửa loại ${kind.name}` : 'Thêm loại hợp đồng'}
      description="Loại dùng cho form hợp đồng NCC. Loại phụ lục dùng cho các đợt offer gắn vào HĐ nguyên tắc."
      icon={FileText}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField labelStyle="caps" id="kind-code" label="Mã" required error={errors.code?.message}>
          <Input
            {...fieldA11y('kind-code', errors.code?.message)}
            {...form.register('code')}
            className="font-mono uppercase"
            placeholder="PRINCIPLE"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="kind-name"
          label="Tên hiển thị"
          required
          error={errors.name?.message}
        >
          <Input
            {...fieldA11y('kind-name', errors.name?.message)}
            {...form.register('name')}
            placeholder="Hợp đồng nguyên tắc"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="kind-used-for"
          label="Dùng cho"
          required
          error={errors.usedFor?.message}
          hint="Phụ lục offer không tạo HĐ mới mà gắn vào HĐ nguyên tắc, chia theo version."
        >
          <Controller
            control={form.control}
            name="usedFor"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id="kind-used-for"
                  className="w-full"
                  aria-invalid={!!errors.usedFor}
                  aria-describedby={errors.usedFor ? 'kind-used-for-error' : 'kind-used-for-hint'}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {USED_FOR.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="kind-description"
          label="Mô tả"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            {...fieldA11y('kind-description', errors.description?.message)}
            {...form.register('description')}
            rows={2}
            placeholder="Giải thích ngắn để người lập HĐ chọn đúng loại"
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
