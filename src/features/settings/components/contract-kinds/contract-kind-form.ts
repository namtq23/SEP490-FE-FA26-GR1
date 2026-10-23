import { z } from 'zod';
import type { ContractKindInput, ContractKindItem } from '../../services/catalog.types';

/**
 * Form loại hợp đồng (Cấu hình › Loại hợp đồng). `usage` = số HĐ/phụ lục đang dùng mã này: đã dùng
 * thì không cho đổi "Dùng cho" vì HĐ độc lập và phụ lục nằm ở hai bảng khác nhau.
 */
export function contractKindSchema(kinds: ContractKindItem[], editing?: ContractKindItem) {
  return z
    .object({
      code: z
        .string()
        .trim()
        .min(1, 'Nhập mã loại')
        .transform((v) => v.toUpperCase())
        .pipe(z.string().regex(/^[A-Z0-9_]{1,20}$/, 'Mã gồm chữ hoa, số, gạch dưới (vd PRINCIPLE)')),
      name: z.string().trim().min(1, 'Nhập tên loại').max(100, 'Tên tối đa 100 ký tự'),
      description: z.string().trim().max(300, 'Mô tả tối đa 300 ký tự'),
      /** `addendum` = phụ lục gắn vào HĐ chính, `standalone` = HĐ ký riêng. */
      usedFor: z.enum(['standalone', 'addendum']),
    })
    .superRefine((v, ctx) => {
      if (kinds.some((k) => k.id !== editing?.id && k.code === v.code)) {
        ctx.addIssue({ code: 'custom', path: ['code'], message: `Mã loại ${v.code} đã tồn tại` });
      }
      const used = editing?.usageCount ?? 0;
      if (editing && used > 0 && v.usedFor !== (editing.isAddendum ? 'addendum' : 'standalone')) {
        ctx.addIssue({
          code: 'custom',
          path: ['usedFor'],
          message: `Đang dùng ở ${used} hợp đồng/phụ lục — không đổi được mục đích`,
        });
      }
    });
}

export type ContractKindFormValues = z.input<ReturnType<typeof contractKindSchema>>;
export type ContractKindFormOutput = z.output<ReturnType<typeof contractKindSchema>>;

export function contractKindFormValues(k?: ContractKindItem): ContractKindFormValues {
  return {
    code: k?.code ?? '',
    name: k?.name ?? '',
    description: k?.description ?? '',
    usedFor: k?.isAddendum ? 'addendum' : 'standalone',
  };
}

export function toContractKindInput(v: ContractKindFormOutput): ContractKindInput {
  return {
    code: v.code,
    name: v.name,
    description: v.description || undefined,
    isAddendum: v.usedFor === 'addendum',
  };
}
