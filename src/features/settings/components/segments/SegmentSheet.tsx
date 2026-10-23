import { zodResolver } from '@hookform/resolvers/zod';
import { Globe2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSaveSegment } from '../../hooks/use-catalog';
import type { MarketSegment } from '../../services/catalog.types';
import { CountryPicker } from './CountryPicker';
import {
  segmentFormValues,
  segmentSchema,
  toSegmentInput,
  type SegmentFormOutput,
  type SegmentFormValues,
} from './segment-form';

interface SegmentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  segment?: MarketSegment;
  segments: MarketSegment[];
}

/** Sheet thêm/sửa phân khúc thị trường (Cấu hình › Phân khúc). */
export function SegmentSheet({ open, onOpenChange, segment, segments }: SegmentSheetProps) {
  const schema = useMemo(() => segmentSchema(segments, segment?.id), [segments, segment?.id]);
  const form = useForm<SegmentFormValues, unknown, SegmentFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: segmentFormValues(segment),
    mode: 'onTouched',
  });
  const save = useSaveSegment();
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) form.reset(segmentFormValues(segment));
  }, [open, segment, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: segment?.id, input: toSegmentInput(values, segment) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={segment ? `Sửa phân khúc ${segment.name}` : 'Thêm phân khúc'}
      description="Phân khúc quyết định cột giá trong bảng giá và markup gợi ý khi tạo báo giá."
      icon={Globe2}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <FormField labelStyle="caps" id="seg-code" label="Mã" required error={errors.code?.message}>
          <Input
            {...fieldA11y('seg-code', errors.code?.message)}
            {...form.register('code')}
            className="font-mono uppercase"
            placeholder="EAST_ASIA"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="seg-name"
          label="Tên phân khúc"
          required
          error={errors.name?.message}
        >
          <Input
            {...fieldA11y('seg-name', errors.name?.message)}
            {...form.register('name')}
            placeholder="Đông Á"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="seg-countries"
          label="Quốc gia"
          required
          error={errors.countries?.message}
          hint="Chọn từ danh sách quốc gia chuẩn ISO (cùng nguồn với Quản trị › Khu vực)"
          className="sm:col-span-2"
        >
          <Controller
            control={form.control}
            name="countries"
            render={({ field }) => (
              <CountryPicker
                id="seg-countries"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.countries}
                describedBy={errors.countries ? 'seg-countries-error' : 'seg-countries-hint'}
              />
            )}
          />
        </FormField>
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
          <FormField
            labelStyle="caps"
            id="seg-min"
            label="Markup tối thiểu (%)"
            required
            error={errors.markupMinPct?.message}
          >
            <Input
              inputMode="decimal"
              {...fieldA11y('seg-min', errors.markupMinPct?.message)}
              {...form.register('markupMinPct')}
            />
          </FormField>
          <FormField
            labelStyle="caps"
            id="seg-max"
            label="Markup tối đa (%)"
            required
            error={errors.markupMaxPct?.message}
            hint="Báo giá mới đặt markup mặc định ở giữa khoảng"
          >
            <Input
              inputMode="decimal"
              {...fieldA11y('seg-max', errors.markupMaxPct?.message, true)}
              {...form.register('markupMaxPct')}
            />
          </FormField>
        </div>
        <FormField
          labelStyle="caps"
          id="seg-surcharge"
          label="Quy tắc phụ thu"
          error={errors.surchargeNote?.message}
          hint="Mô tả phụ thu riêng của phân khúc, vd no-shopping cộng phụ phí hướng dẫn viên"
          className="sm:col-span-2"
        >
          <Textarea
            rows={3}
            {...fieldA11y('seg-surcharge', errors.surchargeNote?.message, true)}
            {...form.register('surchargeNote')}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
