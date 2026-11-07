import { CircleAlert, Plus, X } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { errorAt, fieldA11y, FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { emptyMenuItemRow, MAX_MENU_ITEMS } from '../../utils/menu-items-schema';
import type { ServiceForm } from './service-field-inputs';

/**
 * Danh sách món của suất ăn (`menuItems` — BE lưu JSON trong MỘT cột `menu_package.menu_items`).
 * Không có ô giá: giá nhà hàng tính theo PAX và chia phân khúc nên nhập ở ma trận bảng giá rồi duyệt.
 * Luật kiểm trùng với BE: ít nhất một món, mỗi món phải có tên (xem utils/menu-items-schema.ts).
 */
export function MenuItemsEditor({ form }: { form: ServiceForm }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'menuItems.items' });
  const errors = form.formState.errors;
  const listError = errorAt(errors, 'menuItems.items');

  return (
    <fieldset className="grid gap-2 sm:col-span-2">
      <legend className="mb-1.5 text-caption font-semibold text-ink-2">
        Danh sách món <span className="font-normal text-ink-3">· giá/suất nhập ở bảng giá</span>
      </legend>

      <div className="grid gap-3 sm:grid-cols-2">
        <MenuPaxInput form={form} name="menuItems.minPax" label="Khách tối thiểu của suất" />
        <MenuPaxInput form={form} name="menuItems.maxPax" label="Khách tối đa của suất" />
      </div>

      {fields.length === 0 && (
        <p className="rounded-md border border-dashed border-rule-strong px-3 py-2 text-caption text-ink-3">
          Chưa có món — thêm từng món của suất ăn (vd Gỏi cuốn, Cá kho tộ).
        </p>
      )}

      {fields.map((field, i) => {
        const nameError = errorAt(errors, `menuItems.items.${i}.name`);
        const noteError = errorAt(errors, `menuItems.items.${i}.note`);
        const error = nameError ?? noteError;
        const errorId = `svc-menu-item-${i}-error`;
        return (
          <div key={field.id} className="grid gap-1">
            <div className="flex items-start gap-2">
              <span className="pt-2 text-caption text-ink-3 tabular-nums">{i + 1}.</span>
              <Input
                {...form.register(`menuItems.items.${i}.name`)}
                {...fieldA11y(`svc-menu-item-${i}-name`, nameError)}
                aria-label={`Tên món ${i + 1}`}
                placeholder="Tên món"
                className="min-w-0 flex-1"
              />
              <Input
                {...form.register(`menuItems.items.${i}.note`)}
                {...fieldA11y(`svc-menu-item-${i}-note`, noteError)}
                aria-label={`Ghi chú món ${i + 1}`}
                placeholder="Ghi chú (vd 2 cuốn/khách)"
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="mt-0.5"
                onClick={() => remove(i)}
                aria-label={`Bỏ món ${i + 1}`}
              >
                <X aria-hidden />
              </Button>
            </div>
            {error && (
              <p id={errorId} className="inline-flex items-center gap-1 pl-5 text-caption text-danger">
                <CircleAlert aria-hidden className="size-3.5" /> {error}
              </p>
            )}
          </div>
        );
      })}

      {listError && (
        <p className="inline-flex items-center gap-1 text-caption text-danger">
          <CircleAlert aria-hidden className="size-3.5" /> {listError}
        </p>
      )}

      <Button
        type="button"
        variant="link"
        size="sm"
        className="justify-self-start"
        disabled={fields.length >= MAX_MENU_ITEMS}
        onClick={() => append(emptyMenuItemRow())}
      >
        <Plus aria-hidden /> Thêm món
      </Button>
    </fieldset>
  );
}

/** Số khách của riêng suất ăn (khác "Khách tối thiểu" của cả gói menu). Để trống = không giới hạn. */
function MenuPaxInput({
  form,
  name,
  label,
}: {
  form: ServiceForm;
  name: 'menuItems.minPax' | 'menuItems.maxPax';
  label: string;
}) {
  const id = `svc-${name.replace('.', '-')}`;
  const error = errorAt(form.formState.errors, name);
  const hint = 'Để trống = không giới hạn';
  return (
    <FormField id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <Input
          {...fieldA11y(id, error, hint)}
          {...form.register(name)}
          inputMode="numeric"
          className="pr-12"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-caption text-ink-3">
          khách
        </span>
      </div>
    </FormField>
  );
}
