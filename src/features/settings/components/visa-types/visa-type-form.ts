import { z } from 'zod';
import type { VisaTypeInput, VisaTypeItem } from '../../services/visa-types.api';

export function visaTypeSchema(types: VisaTypeItem[], editing?: VisaTypeItem) {
  return z
    .object({
      code: z
        .string()
        .trim()
        .min(1, 'Nhập mã loại')
        .transform((v) => v.toUpperCase())
        .pipe(z.string().regex(/^[A-Z0-9_-]{1,50}$/, 'Mã gồm chữ hoa, số, gạch dưới (vd APPROVAL_LETTER)')),
      name: z.string().trim().min(1, 'Nhập tên loại').max(100, 'Tên tối đa 100 ký tự'),
      description: z.string().trim().max(1000, 'Mô tả tối đa 1000 ký tự'),
    })
    .superRefine((v, ctx) => {
      if (types.some((t) => t.id !== editing?.id && t.code === v.code))
        ctx.addIssue({ code: 'custom', path: ['code'], message: `Mã loại ${v.code} đã tồn tại` });
    });
}

export type VisaTypeFormValues = z.input<ReturnType<typeof visaTypeSchema>>;
export type VisaTypeFormOutput = z.output<ReturnType<typeof visaTypeSchema>>;

export const visaTypeFormValues = (t?: VisaTypeItem): VisaTypeFormValues => ({
  code: t?.code ?? '',
  name: t?.name ?? '',
  description: t?.description ?? '',
});

export const toVisaTypeInput = (v: VisaTypeFormOutput): VisaTypeInput => ({
  code: v.code,
  name: v.name,
  description: v.description || undefined,
});
