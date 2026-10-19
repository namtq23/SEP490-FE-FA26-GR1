import { z } from 'zod';
import { numberField, numberText } from '@/components/common/Form';
import type { MarketSegment, MarketSegmentInput } from '../../services/catalog.types';
import { SEGMENT_CODE_PATTERN } from '../../utils/segment-utils';

/** Form phân khúc: mã, tên, quốc gia, khoảng markup gợi ý, quy tắc phụ thu. */
export function segmentSchema(segments: MarketSegment[], editingId?: string) {
  return z
    .object({
      code: z
        .string()
        .trim()
        .min(1, 'Nhập mã phân khúc')
        .transform((v) => v.toUpperCase())
        .pipe(z.string().regex(SEGMENT_CODE_PATTERN, 'Mã gồm chữ hoa, số, gạch dưới (vd EAST_ASIA)')),
      name: z.string().trim().min(1, 'Nhập tên phân khúc').max(60, 'Tên tối đa 60 ký tự'),
      countries: z.array(z.string()).min(1, 'Thêm ít nhất một mã nước'),
      markupMinPct: numberField('Markup tối thiểu', {
        min: 0,
        max: 100,
        rangeMessage: 'Nhập % từ 0 đến 100',
      }),
      markupMaxPct: numberField('Markup tối đa', { min: 0, max: 100, rangeMessage: 'Nhập % từ 0 đến 100' }),
      surchargeNote: z.string().trim().max(200, 'Tối đa 200 ký tự'),
    })
    .superRefine((v, ctx) => {
      if (segments.some((s) => s.id !== editingId && s.code === v.code)) {
        ctx.addIssue({ code: 'custom', path: ['code'], message: `Mã phân khúc ${v.code} đã tồn tại` });
      }
      if (v.markupMinPct > v.markupMaxPct) {
        ctx.addIssue({ code: 'custom', path: ['markupMaxPct'], message: 'Markup tối đa phải ≥ tối thiểu' });
      }
    });
}

export type SegmentFormValues = z.input<ReturnType<typeof segmentSchema>>;
export type SegmentFormOutput = z.output<ReturnType<typeof segmentSchema>>;

export function segmentFormValues(s?: MarketSegment): SegmentFormValues {
  return {
    code: s?.code ?? '',
    name: s?.name ?? '',
    countries: s?.countries ?? [],
    markupMinPct: numberText(s?.markupMinPct ?? 10),
    markupMaxPct: numberText(s?.markupMaxPct ?? 15),
    surchargeNote: s?.surchargeNote ?? '',
  };
}

export function toSegmentInput(v: SegmentFormOutput, s?: MarketSegment): MarketSegmentInput {
  return {
    ...v,
    surchargeNote: v.surchargeNote || undefined,
    sortOrder: s?.sortOrder ?? 0,
    disabled: s?.disabled,
  };
}
