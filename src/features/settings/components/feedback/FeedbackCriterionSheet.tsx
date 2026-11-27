import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquareText } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { useCreateFeedbackCriterion, useUpdateFeedbackCriterion } from '../../hooks/use-feedback-settings';
import type { FeedbackCriterion } from '../../services/feedback-settings.api';

/** Mã dành cho câu hỏi cố định của form (khớp RESERVED_CODES ở BE). */
const RESERVED = ['TOUR_CODE', 'NAME', 'NATIONALITY', 'RECOMMEND', 'BEST', 'IMPROVE', 'CONSENT'];

const name = z.string().trim().min(1, 'Bắt buộc').max(150, 'Tối đa 150 ký tự');

function schemaFor(existing: FeedbackCriterion[], editing?: FeedbackCriterion) {
  return z.object({
    code: editing
      ? z.string()
      : z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z][A-Z0-9_]{1,29}$/, 'Chữ hoa, số, gạch dưới; bắt đầu bằng chữ (vd SHOPPING)')
          .refine((c) => !RESERVED.includes(c), 'Mã này dành cho câu hỏi cố định của form')
          .refine((c) => !existing.some((e) => e.code === c), 'Đã có tiêu chí mã này'),
    nameVi: name,
    nameEn: name,
    nameZh: name,
  });
}
type Values = z.input<ReturnType<typeof schemaFor>>;

const blank: Values = { code: '', nameVi: '', nameEn: '', nameZh: '' };

/** Sheet thêm/sửa tiêu chí feedback. Mã chỉ nhập khi thêm: điểm đã nhập lưu theo mã nên không đổi được. */
export function FeedbackCriterionSheet({
  open,
  onOpenChange,
  criterion,
  criteria,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  criterion?: FeedbackCriterion;
  criteria: FeedbackCriterion[];
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schemaFor(criteria, criterion)),
    defaultValues: blank,
  });
  const create = useCreateFeedbackCriterion();
  const update = useUpdateFeedbackCriterion();
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) form.reset(criterion ? { ...criterion } : blank);
  }, [open, criterion, form]);

  const done = { onSuccess: () => onOpenChange(false) };
  const submit = form.handleSubmit((v) =>
    criterion
      ? update.mutate(
          { id: criterion.id, patch: { nameVi: v.nameVi, nameEn: v.nameEn, nameZh: v.nameZh } },
          done,
        )
      : create.mutate({ ...v, code: v.code.trim().toUpperCase() }, done),
  );

  const field = (key: 'nameVi' | 'nameEn' | 'nameZh', label: string, placeholder: string) => (
    <FormField labelStyle="caps" id={`fc-${key}`} label={label} required error={errors[key]?.message}>
      <Input
        {...fieldA11y(`fc-${key}`, errors[key]?.message)}
        {...form.register(key)}
        placeholder={placeholder}
      />
    </FormField>
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={criterion ? `Sửa tiêu chí ${criterion.code}` : 'Thêm tiêu chí feedback'}
      description="Tiêu chí chấm 1–5 trên form feedback của mọi tour. Tiêu đề trên form sẽ là “[MÃ] Việt / English / 中文”."
      icon={MessageSquareText}
      dirty={isDirty}
      onSubmit={submit}
      submitting={create.isPending || update.isPending}
    >
      <div className="grid gap-4">
        <FormField
          labelStyle="caps"
          id="fc-code"
          label="Mã"
          required={!criterion}
          error={errors.code?.message}
          hint={criterion ? 'Mã không đổi được sau khi tạo.' : undefined}
        >
          <Input
            {...fieldA11y('fc-code', errors.code?.message)}
            {...form.register('code')}
            disabled={!!criterion}
            className="font-mono uppercase"
            placeholder="SHOPPING"
          />
        </FormField>
        {field('nameVi', 'Tên tiếng Việt', 'Điểm mua sắm')}
        {field('nameEn', 'Tên tiếng Anh', 'Shopping stops')}
        {field('nameZh', 'Tên tiếng Trung', '购物点')}
      </div>
    </EditSheet>
  );
}
