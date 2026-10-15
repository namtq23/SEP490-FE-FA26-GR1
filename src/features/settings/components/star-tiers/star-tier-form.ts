import { z } from 'zod';
import type { StarTier, StarTierInput } from '../../services/catalog.types';

/** Form hạng sao: 3★/4★ là hạng tiêu chuẩn; 5★ chia quốc tế / local / gần ngưỡng. */
export function starTierSchema(tiers: StarTier[], editingId?: string) {
  return z
    .object({
      code: z
        .string()
        .trim()
        .min(1, 'Nhập mã hạng')
        .transform((v) => v.toUpperCase())
        .pipe(z.string().regex(/^[A-Z0-9_]{1,12}$/, 'Mã gồm chữ hoa, số, gạch dưới (vd 5_INTL)')),
      name: z.string().trim().min(1, 'Nhập tên hạng').max(40, 'Tên tối đa 40 ký tự'),
      stars: z.enum(['3', '4', '5']),
      equivalentTier: z.enum(['standard', 'international', 'local', 'near_threshold']),
    })
    .superRefine((v, ctx) => {
      if (tiers.some((t) => t.id !== editingId && t.code === v.code)) {
        ctx.addIssue({ code: 'custom', path: ['code'], message: `Mã hạng ${v.code} đã tồn tại` });
      }
      if (v.stars !== '5' && v.equivalentTier !== 'standard') {
        ctx.addIssue({
          code: 'custom',
          path: ['equivalentTier'],
          message: 'Hạng 3★/4★ chỉ có hạng tiêu chuẩn',
        });
      }
      if (v.stars === '5' && v.equivalentTier === 'standard') {
        ctx.addIssue({
          code: 'custom',
          path: ['equivalentTier'],
          message: 'Hạng 5★ cần chọn quốc tế, local hoặc gần ngưỡng',
        });
      }
    });
}

export type StarTierFormValues = z.input<ReturnType<typeof starTierSchema>>;
export type StarTierFormOutput = z.output<ReturnType<typeof starTierSchema>>;

export function starTierFormValues(t?: StarTier): StarTierFormValues {
  return {
    code: t?.code ?? '',
    name: t?.name ?? '',
    stars: String(t?.stars ?? 5) as StarTierFormValues['stars'],
    equivalentTier: t?.equivalentTier ?? 'international',
  };
}

export function toStarTierInput(v: StarTierFormOutput, t?: StarTier): StarTierInput {
  return { ...v, stars: Number(v.stars) as StarTier['stars'], sortOrder: t?.sortOrder ?? 0 };
}
