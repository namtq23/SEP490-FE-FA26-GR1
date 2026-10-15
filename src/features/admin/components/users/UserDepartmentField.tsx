import { Controller, type UseFormReturn } from 'react-hook-form';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEPARTMENT_LABELS } from '@/lib/labels';
import type { Department } from '@/types/common';
import type { UserFormOutput, UserFormValues } from './user-form';

const DEPARTMENTS = Object.keys(DEPARTMENT_LABELS) as Department[];

/** Bộ phận: chọn được khi vai trò theo bộ phận (Nhân viên giá, Quản lý); còn lại "Toàn công ty". */
export function UserDepartmentField({
  form,
  scoped,
}: {
  form: UseFormReturn<UserFormValues, unknown, UserFormOutput>;
  scoped: boolean;
}) {
  const error = form.formState.errors.department?.message;
  if (!scoped)
    return (
      <FormField
        labelStyle="caps"
        id="user-dept-none"
        label="Bộ phận"
        hint="Vai trò toàn công ty — không gắn bộ phận"
      >
        <Input id="user-dept-none" value="Toàn công ty" disabled readOnly />
      </FormField>
    );
  return (
    <FormField labelStyle="caps" id="user-dept" label="Bộ phận" required error={error}>
      <Controller
        control={form.control}
        name="department"
        render={({ field }) => (
          <Select value={field.value || undefined} onValueChange={field.onChange}>
            <SelectTrigger className="w-full" {...fieldA11y('user-dept', error)}>
              <SelectValue placeholder="Chọn bộ phận" />
            </SelectTrigger>
            <SelectContent>
              {DEPARTMENTS.map((d) => (
                <SelectItem key={d} value={d}>
                  {DEPARTMENT_LABELS[d]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </FormField>
  );
}
