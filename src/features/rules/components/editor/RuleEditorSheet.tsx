import { ListChecks, Send } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { DatePicker } from '@/components/common/DatePicker';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { ServiceType } from '@/types/common';
import type { RuleLookup } from '../../hooks/use-rule-lookup';
import { AdjustmentFields } from './AdjustmentFields';
import { ConditionBuilder } from './ConditionBuilder';
import {
  MODE_DESCRIPTIONS,
  EXCEPTION_SCOPE,
  kindsForService,
  MODE_TITLES,
  type EditableRule,
  type EditorMode,
} from './editor-config';
import { KindPicker, ServiceTypePicker } from './KindPicker';
import { RuleExampleBox } from './RuleExampleBox';
import { RuleQuotationsSection } from './RuleQuotationsSection';
import { ScopeFields } from './ScopeFields';
import { StatusField } from './StatusField';
import { SupplierFields, type SupplierOption } from './SupplierFields';
import type { RuleFormValues } from './rule-form';
import { useRuleEditor } from './use-rule-editor';

interface RuleEditorSheetProps {
  mode: EditorMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule?: EditableRule;
  /** Tạo mới từ mẫu (Nhân bản). */
  template?: EditableRule;
  readOnly?: boolean;
  lookup: RuleLookup;
  suppliers?: SupplierOption[];
  onSaved?: (id: string) => void;
  /** Dịch vụ được chọn (Quản lý: theo bộ phận); bỏ trống = mọi dịch vụ. */
  allowedServices?: readonly ServiceType[];
}

const SECTION = 'text-label text-ink-3 uppercase';

/** Trình sửa quy tắc (RuleEditor, Sheet 720px): tên, loại, phạm vi, điều kiện, giá trị, hiệu lực, ví dụ trước/sau. */
export function RuleEditorSheet({
  mode,
  open,
  onOpenChange,
  rule,
  template,
  readOnly,
  lookup,
  suppliers = [],
  onSaved,
  allowedServices,
}: RuleEditorSheetProps) {
  const { can } = usePermissions();
  const { form, submit, proposeShared, saveAndPropose, pending, changeService } = useRuleEditor({
    mode,
    open,
    rule,
    template,
    onDone: () => onOpenChange(false),
    onSaved,
  });
  // useWatch không tên trả đủ giá trị form (có mặc định); đối tượng mới mỗi lần đổi → ô Ví dụ tính lại.
  const values = useWatch({ control: form.control }) as RuleFormValues;
  // Tạo mới / nhân bản: mặc định Khách sạn — Quản lý bộ phận khác chuyển sang dịch vụ đầu tiên của mình.
  const firstAllowed = allowedServices?.[0];
  useEffect(() => {
    if (!open || rule || readOnly || !allowedServices || !firstAllowed) return;
    const current = form.getValues('serviceTypes');
    if (current.every((t) => allowedServices.includes(t))) return;
    changeService(firstAllowed);
    // Dịch vụ mặc định của người dùng, không phải thay đổi của họ → không hỏi "Bỏ thay đổi" khi đóng.
    form.reset(form.getValues());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi mở trình sửa
  }, [open, rule, template]);
  const { errors, isDirty } = form.formState;
  const exception = mode === 'exception';
  const titles = MODE_TITLES[mode];

  const footerStart = readOnly ? null : mode === 'rule' && can('shared_rules.propose') ? (
    <Button type="button" variant="link" onClick={proposeShared} disabled={pending}>
      <Send aria-hidden /> Đề xuất dùng chung
    </Button>
  ) : mode === 'shared' ? (
    <Button type="button" variant="link" onClick={saveAndPropose} disabled={pending}>
      <Send aria-hidden /> Lưu và gửi Tổng quản duyệt
    </Button>
  ) : null;

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={readOnly ? titles.view : rule ? titles.edit : titles.create}
      description={readOnly ? 'Chỉ xem' : MODE_DESCRIPTIONS[mode]}
      icon={ListChecks}
      dirty={isDirty}
      readOnly={readOnly}
      onSubmit={submit}
      submitLabel={mode === 'shared' ? 'Lưu nháp' : 'Lưu'}
      submitting={pending}
      footerStart={footerStart}
    >
      <fieldset disabled={readOnly} className="grid gap-5">
        <FormField
          labelStyle="caps"
          id="rule-types"
          label="Loại dịch vụ"
          required
          error={errors.serviceTypes?.message}
          hint={
            !readOnly && values.serviceTypes.length > 1
              ? 'Quy tắc cũ áp dụng nhiều dịch vụ. Chọn một dịch vụ để lưu lại.'
              : undefined
          }
        >
          <Controller
            control={form.control}
            name="serviceTypes"
            render={({ field }) => (
              <ServiceTypePicker
                id="rule-types"
                value={field.value}
                onChange={(types) => types[0] && changeService(types[0])}
                disabled={readOnly}
                allowed={allowedServices}
                invalid={!!errors.serviceTypes}
              />
            )}
          />
        </FormField>
        {exception && <SupplierFields form={form} suppliers={suppliers} />}
        <FormField labelStyle="caps" id="rule-name" label="Tên quy tắc" required error={errors.name?.message}>
          <Input
            {...fieldA11y('rule-name', errors.name?.message)}
            {...form.register('name')}
            placeholder={exception ? 'Vd: Ưu đãi đoàn từ 20 khách' : 'Vd: Phụ thu cuối tuần +15% 4–5★'}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="rule-kind"
          label="Loại quy tắc"
          required
          error={errors.kind?.message}
        >
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <KindPicker
                id="rule-kind"
                kinds={
                  readOnly && values.serviceTypes.length > 1
                    ? [field.value]
                    : kindsForService(
                        mode,
                        values.serviceTypes.length === 1 ? values.serviceTypes[0] : undefined,
                      )
                }
                value={field.value}
                onChange={field.onChange}
                disabled={readOnly}
              />
            )}
          />
        </FormField>
        {mode !== 'shared' && <StatusField form={form} disabled={readOnly} />}
        <div className="grid gap-1.5">
          {/* Ngoại lệ: hạng sao, khu vực đã cố định theo khách sạn, mùa trùng với ngày hiệu lực → chỉ còn phân khúc. */}
          <span className={SECTION}>{exception ? 'Phân khúc áp dụng' : 'Phạm vi áp dụng'}</span>
          <ScopeFields
            form={form}
            lookup={lookup}
            disabled={readOnly}
            attributes={exception ? EXCEPTION_SCOPE : undefined}
          />
        </div>
        <div className="grid gap-1.5">
          <span className={SECTION}>Điều kiện</span>
          <ConditionBuilder form={form} disabled={readOnly} />
        </div>
        <AdjustmentFields form={form} disabled={readOnly} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            labelStyle="caps"
            id="rule-from"
            label="Hiệu lực từ"
            required
            error={errors.validFrom?.message}
          >
            <Controller
              control={form.control}
              name="validFrom"
              render={({ field }) => (
                <DatePicker
                  {...fieldA11y('rule-from', errors.validFrom?.message)}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={readOnly}
                  monthYearSelect
                  className="w-full"
                />
              )}
            />
          </FormField>
          <FormField labelStyle="caps" id="rule-to" label="Đến" required error={errors.validTo?.message}>
            <Controller
              control={form.control}
              name="validTo"
              render={({ field }) => (
                <DatePicker
                  {...fieldA11y('rule-to', errors.validTo?.message)}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={readOnly}
                  monthYearSelect
                  className="w-full"
                />
              )}
            />
          </FormField>
        </div>
        <FormField labelStyle="caps" id="rule-note" label="Ghi chú" error={errors.note?.message}>
          <Textarea rows={2} {...fieldA11y('rule-note', errors.note?.message)} {...form.register('note')} />
        </FormField>
        {/* Dòng mẫu là của khách sạn khác → với ngoại lệ luôn "không áp", không có ích. */}
        {!exception && <RuleExampleBox values={values} samples={lookup.samples} lookup={lookup.lookup} />}
      </fieldset>
      {rule && mode !== 'shared' && (
        <div className="mt-5">
          <RuleQuotationsSection variant={exception ? 'exception' : 'rule'} ruleId={rule.id} />
        </div>
      )}
    </EditSheet>
  );
}
