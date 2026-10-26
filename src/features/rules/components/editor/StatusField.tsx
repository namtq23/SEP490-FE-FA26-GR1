import { Controller, type UseFormReturn } from 'react-hook-form';
import { Switch } from '@/components/ui/switch';
import type { RuleFormValues } from './rule-form';

/** Bật/tắt quy tắc ngay trong trình sửa (cùng tác dụng công tắc "Bật" ở danh sách). */
export function StatusField({ form, disabled }: { form: UseFormReturn<RuleFormValues>; disabled?: boolean }) {
  return (
    <Controller
      control={form.control}
      name="status"
      render={({ field }) => (
        <div className="flex items-center gap-2">
          <Switch
            id="rule-status"
            checked={field.value === 'active'}
            onCheckedChange={(on) => field.onChange(on ? 'active' : 'paused')}
            disabled={disabled}
          />
          <label htmlFor="rule-status" className="text-table text-ink">
            {field.value === 'active' ? 'Đang áp dụng' : 'Tạm tắt'}
            <span className="ml-2 text-caption text-ink-3">
              {field.value === 'active'
                ? 'Báo giá khớp điều kiện sẽ dùng quy tắc này.'
                : 'Lưu lại nhưng chưa áp cho báo giá nào.'}
            </span>
          </label>
        </div>
      )}
    />
  );
}
