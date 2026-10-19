import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarRange } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { DatePicker } from '@/components/common/DatePicker';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSaveSeason } from '../../hooks/use-catalog';
import type { Season, SeasonType } from '../../services/catalog.types';
import { SEASON_TYPE_LABELS } from '../../utils/season-utils';
import {
  seasonFormValues,
  seasonSchema,
  toSeasonInput,
  type SeasonFormOutput,
  type SeasonFormValues,
} from './season-form';

interface SeasonSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  season?: Season;
  seasons: Season[];
}

const TYPES = Object.keys(SEASON_TYPE_LABELS) as SeasonType[];

/** Sheet thêm/sửa mùa (Cấu hình › Mùa). */
export function SeasonSheet({ open, onOpenChange, season, seasons }: SeasonSheetProps) {
  const schema = useMemo(() => seasonSchema(seasons, season?.id), [seasons, season?.id]);
  const form = useForm<SeasonFormValues, unknown, SeasonFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: seasonFormValues(season),
    mode: 'onTouched',
  });
  const save = useSaveSeason();
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) form.reset(seasonFormValues(season));
  }, [open, season, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: season?.id, input: toSeasonInput(values, season) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={season ? `Sửa mùa ${season.name}` : 'Thêm mùa'}
      description="Mùa quyết định cột giá theo ngày. Hai mùa chồng ngày: mùa ưu tiên cao hơn thắng."
      icon={CalendarRange}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <FormField labelStyle="caps" id="season-name" label="Tên mùa" required error={errors.name?.message}>
          <Input
            {...fieldA11y('season-name', errors.name?.message)}
            {...form.register('name')}
            placeholder="Lễ 30/4 2027"
          />
        </FormField>
        <FormField labelStyle="caps" id="season-code" label="Mã" required error={errors.code?.message}>
          <Input
            {...fieldA11y('season-code', errors.code?.message)}
            {...form.register('code')}
            className="font-mono uppercase"
            placeholder="LE304"
          />
        </FormField>
        <FormField labelStyle="caps" id="season-type" label="Loại mùa" required className="sm:col-span-2">
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="season-type" className="w-full sm:w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {SEASON_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
          <FormField
            labelStyle="caps"
            id="season-from"
            label="Từ ngày"
            required
            error={errors.startDate?.message}
          >
            <Controller
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <DatePicker
                  {...fieldA11y('season-from', errors.startDate?.message)}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  className="w-full"
                />
              )}
            />
          </FormField>
          <FormField
            labelStyle="caps"
            id="season-to"
            label="Đến ngày"
            required
            error={errors.endDate?.message}
          >
            <Controller
              control={form.control}
              name="endDate"
              render={({ field }) => (
                <DatePicker
                  {...fieldA11y('season-to', errors.endDate?.message)}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  className="w-full"
                />
              )}
            />
          </FormField>
        </div>
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
          <FormField
            labelStyle="caps"
            id="season-priority"
            label="Ưu tiên"
            required
            error={errors.priority?.message}
            hint="1–9 · số lớn hơn thắng khi chồng ngày"
          >
            <Input
              inputMode="numeric"
              {...fieldA11y('season-priority', errors.priority?.message, true)}
              {...form.register('priority')}
            />
          </FormField>
          <FormField
            labelStyle="caps"
            id="season-surcharge"
            label="Phụ thu mặc định (%)"
            required
            error={errors.defaultSurchargePct?.message}
            hint="Áp khi bảng giá của mùa không ghi phụ thu riêng"
          >
            <Input
              inputMode="decimal"
              {...fieldA11y('season-surcharge', errors.defaultSurchargePct?.message, true)}
              {...form.register('defaultSurchargePct')}
            />
          </FormField>
        </div>
      </div>
    </EditSheet>
  );
}
