import { z } from 'zod';
import { dateField, numberField, numberText } from '@/components/common/Form';
import type { Season, SeasonInput } from '../../services/catalog.types';
import { validateSeason } from '../../utils/season-utils';

/** Form mùa: tên, mã, loại, từ–đến, ưu tiên, % phụ thu mặc định. Trùng ngày cùng ưu tiên bị chặn. */
export function seasonSchema(seasons: Season[], editingId?: string) {
  return z
    .object({
      name: z.string().trim().min(1, 'Nhập tên mùa').max(60, 'Tên mùa tối đa 60 ký tự'),
      code: z
        .string()
        .trim()
        .min(1, 'Nhập mã mùa')
        .transform((v) => v.toUpperCase())
        .pipe(z.string().regex(/^[A-Z0-9_]{2,12}$/, 'Mã gồm 2–12 chữ hoa, số, gạch dưới')),
      type: z.enum(['peak', 'off_peak', 'shoulder', 'holiday']),
      startDate: dateField('Chọn ngày bắt đầu'),
      endDate: dateField('Chọn ngày kết thúc'),
      priority: numberField('Ưu tiên', { min: 1, max: 9, int: true }),
      defaultSurchargePct: numberField('Phụ thu mặc định', {
        min: -50,
        max: 100,
        rangeMessage: 'Nhập % từ −50 đến 100',
      }),
    })
    .superRefine((v, ctx) => {
      if (v.endDate < v.startDate) {
        ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'Ngày kết thúc phải sau ngày bắt đầu' });
        return;
      }
      if (seasons.some((s) => s.id !== editingId && s.code === v.code)) {
        ctx.addIssue({ code: 'custom', path: ['code'], message: `Mã ${v.code} đã có` });
      }
      const clash = validateSeason({ ...v, id: editingId }, seasons);
      if (clash) ctx.addIssue({ code: 'custom', path: ['priority'], message: clash });
    });
}

export type SeasonFormValues = z.input<ReturnType<typeof seasonSchema>>;
export type SeasonFormOutput = z.output<ReturnType<typeof seasonSchema>>;

export function seasonFormValues(season?: Season): SeasonFormValues {
  return {
    name: season?.name ?? '',
    code: season?.code ?? '',
    type: season?.type ?? 'holiday',
    startDate: season?.startDate ?? '',
    endDate: season?.endDate ?? '',
    priority: numberText(season?.priority ?? 2),
    defaultSurchargePct: numberText(season?.defaultSurchargePct ?? 0),
  };
}

export function toSeasonInput(v: SeasonFormOutput, season?: Season): SeasonInput {
  return { ...v, disabled: season?.disabled };
}
