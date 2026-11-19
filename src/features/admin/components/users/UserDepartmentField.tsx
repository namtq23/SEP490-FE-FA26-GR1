import { Controller, type UseFormReturn } from 'react-hook-form';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEPARTMENT_LABELS } from '@/lib/labels';
import type { Department } from '@/types/common';
import type { UserFormOutput, UserFormValues } from './user-form';

const DEPARTMENTS = Object.keys(DEPARTMENT_LABELS) as Department[];

/** Giá trị Select cho "chưa xếp bộ phận" (Radix Select không nhận chuỗi rỗng). */
const NONE = '__none';

/**
 * Bộ phận: chọn được khi vai trò theo bộ phận (Nhân viên giá, Quản lý); còn lại "Toàn công ty".
 * Không bắt buộc — người mới onboard có thể để "Chưa xếp bộ phận" rồi xếp sau.
 */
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
    <FormField
      labelStyle="caps"
      id="user-dept"
      label="Bộ phận"
      error={error}
      hint="Để trống khi chưa quyết định; chưa có bộ phận thì chưa nhập/duyệt giá được"
    >
      <Controller
        control={form.control}
        name="department"
        render={({ field }) => (
          <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
            <SelectTrigger className="w-full" {...fieldA11y('user-dept', error, true)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Chưa xếp bộ phận</SelectItem>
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
