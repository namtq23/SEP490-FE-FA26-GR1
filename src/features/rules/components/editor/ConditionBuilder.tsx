import { CircleAlert, Plus, X } from 'lucide-react';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BUILDER_ATTRIBUTES,
  CONDITION_ATTRIBUTE_LABELS,
  CONDITION_OPERATOR_LABELS,
  CONDITION_OPERATORS,
  type BuilderAttribute,
  type ConditionOperator,
} from '../../services/rule.types';
import { ConditionValue } from './ConditionValue';
import { newConditionRow, type ConditionRowValues, type RuleFormValues } from './rule-form';

interface ConditionBuilderProps {
  form: UseFormReturn<RuleFormValues>;
  disabled?: boolean;
}

/** Điều kiện "[thuộc tính] [toán tử] [giá trị]" nối bằng VÀ; thêm/bỏ dòng. */
export function ConditionBuilder({ form, disabled }: ConditionBuilderProps) {
  const { control } = form;
  const errors = form.formState.errors.conditions;
  const { fields, append, remove, update } = useFieldArray({ control, name: 'conditions' });
  const rows = useWatch({ control, name: 'conditions' }) ?? [];
  const used = new Set(rows.map((r) => r.attribute));
  const nextAttribute = BUILDER_ATTRIBUTES.find((a) => !used.has(a)) ?? 'weekday';

  // setValue từng trường (không remount dòng) để ô số không mất focus khi gõ.
  const patch = (i: number, p: Partial<ConditionRowValues>) => {
    const opts = { shouldDirty: true, shouldValidate: form.formState.isSubmitted };
    if (p.operator !== undefined) form.setValue(`conditions.${i}.operator`, p.operator, opts);
    if (p.values !== undefined) form.setValue(`conditions.${i}.values`, p.values, opts);
    if (p.value !== undefined) form.setValue(`conditions.${i}.value`, p.value, opts);
    if (p.max !== undefined) form.setValue(`conditions.${i}.max`, p.max, opts);
  };

  return (
    <div className="grid gap-2">
      {fields.length === 0 && (
        <p className="rounded-md border border-dashed border-rule-strong px-3 py-2 text-caption text-ink-3">
          Không có điều kiện — quy tắc áp cho mọi dòng trong phạm vi.
        </p>
      )}
      {fields.map((field, i) => {
        const row = rows[i] ?? (field as ConditionRowValues);
        const error = errors?.[i]?.values?.message ?? errors?.[i]?.value?.message;
        const errorId = `cond-${i}-error`;
        return (
          <div key={field.id} className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2 rounded-md border border-rule-strong bg-sheet-2 px-2 py-1.5">
              {i > 0 && <span className="text-label text-ink-3 uppercase">và</span>}
              <Select
                value={row.attribute}
                disabled={disabled}
                onValueChange={(v) => update(i, newConditionRow(v as BuilderAttribute))}
              >
                <SelectTrigger className="h-7 w-44 bg-sheet" aria-label={`Thuộc tính điều kiện ${i + 1}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BUILDER_ATTRIBUTES.map((a) => (
                    <SelectItem key={a} value={a}>
                      {CONDITION_ATTRIBUTE_LABELS[a]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={row.operator}
                disabled={disabled || CONDITION_OPERATORS[row.attribute].length === 1}
                onValueChange={(v) => patch(i, { operator: v as ConditionOperator })}
              >
                <SelectTrigger className="h-7 w-32 bg-sheet" aria-label={`Toán tử điều kiện ${i + 1}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONDITION_OPERATORS[row.attribute].map((op) => (
                    <SelectItem key={op} value={op}>
                      {CONDITION_OPERATOR_LABELS[op]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="min-w-0 flex-1">
                <ConditionValue
                  id={`cond-${i}`}
                  row={row}
                  onChange={(p) => patch(i, p)}
                  invalid={!!error}
                  describedBy={error ? errorId : undefined}
                  disabled={disabled}
                />
              </div>
              {!disabled && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => remove(i)}
                  aria-label={`Bỏ điều kiện ${CONDITION_ATTRIBUTE_LABELS[row.attribute]}`}
                >
                  <X aria-hidden />
                </Button>
              )}
            </div>
            {error && (
              <p id={errorId} className="inline-flex items-center gap-1 text-caption text-danger">
                <CircleAlert aria-hidden className="size-3.5" /> {error}
              </p>
            )}
          </div>
        );
      })}
      {!disabled && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="justify-self-start"
          onClick={() => append(newConditionRow(nextAttribute as BuilderAttribute))}
        >
          <Plus aria-hidden /> Thêm điều kiện
        </Button>
      )}
    </div>
  );
}
