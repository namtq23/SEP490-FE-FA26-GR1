import { Controller, type UseFormReturn } from 'react-hook-form';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { ServiceType } from '@/types/common';
import { RULE_SERVICE_TYPES } from '../../services/rule.types';
import type { RuleFormValues } from './rule-form';

export interface SupplierOption {
  id: string;
  name: string;
  type: ServiceType;
}

/** Ngoại lệ NCC: chọn NCC (đặt loại dịch vụ theo NCC) + căn cứ (phụ lục HĐ). */
export function SupplierFields({
  form,
  suppliers,
}: {
  form: UseFormReturn<RuleFormValues>;
  suppliers: SupplierOption[];
}) {
  const { errors } = form.formState;
  const supplierError = errors.supplierId?.message;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField labelStyle="caps" id="rule-supplier" label="Nhà cung cấp" required error={supplierError}>
        <Controller
          control={form.control}
          name="supplierId"
          render={({ field }) => (
            <Select
              value={field.value || undefined}
              onValueChange={(id) => {
                field.onChange(id);
                const type = suppliers.find((s) => s.id === id)?.type;
                if (type) form.setValue('serviceTypes', [type], { shouldDirty: true });
              }}
            >
              <SelectTrigger className="w-full" {...fieldA11y('rule-supplier', supplierError)}>
                <SelectValue placeholder="Chọn nhà cung cấp" />
              </SelectTrigger>
              <SelectContent>
                {/* Chỉ nhà cung cấp thuộc loại dịch vụ đã hỗ trợ quy tắc (hiện: Lưu trú). */}
                {SERVICE_TYPE_ORDER.filter((t) => RULE_SERVICE_TYPES.includes(t)).map((t) => {
                  const rows = suppliers.filter((s) => s.type === t);
                  return rows.length ? (
                    <SelectGroup key={t}>
                      <SelectLabel>{SERVICE_TYPE_LABELS[t]}</SelectLabel>
                      {rows.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ) : null;
                })}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      <FormField
        labelStyle="caps"
        id="rule-doc"
        label="Căn cứ"
        error={errors.documentRef?.message}
        hint="Phụ lục / điều khoản HĐ, vd FUR-2026-07/PL02"
      >
        <Input
          {...fieldA11y('rule-doc', errors.documentRef?.message, true)}
          {...form.register('documentRef')}
        />
      </FormField>
    </div>
  );
}
