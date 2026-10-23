import { z } from 'zod';
import type { ContractAddendum, ContractAddendumInput } from '../../services/contract.types';
import { OFFER_KIND } from '../../services/contract.types';

/**
 * Form phụ lục HĐ (BE-PRC-29). Hiệu lực phải nằm trong HĐ chính — mỗi phụ lục offer là một đợt NCC
 * chào giá cho một khoảng thời gian của HĐ nguyên tắc, không phải một HĐ mới.
 */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function addendumSchema(contract: { validFrom: string; validTo: string; code: string }) {
  return z
    .object({
      number: z.string().trim().min(1, 'Nhập số phụ lục').max(100, 'Số phụ lục tối đa 100 ký tự'),
      kind: z
        .string()
        .trim()
        .regex(/^[A-Z0-9_]{1,20}$/, 'Chọn loại phụ lục'),
      validFrom: z.string().regex(ISO_DATE, 'Chọn ngày bắt đầu hiệu lực'),
      validTo: z.string().regex(ISO_DATE, 'Chọn ngày hết hiệu lực'),
      note: z.string().trim().max(300, 'Ghi chú tối đa 300 ký tự'),
    })
    .superRefine((v, ctx) => {
      if (v.validTo < v.validFrom) {
        ctx.addIssue({
          code: 'custom',
          path: ['validTo'],
          message: 'Ngày hết hiệu lực phải sau ngày bắt đầu',
        });
      }
      if (v.validFrom < contract.validFrom) {
        ctx.addIssue({
          code: 'custom',
          path: ['validFrom'],
          message: `Không sớm hơn HĐ ${contract.code} (${contract.validFrom})`,
        });
      }
      if (v.validTo > contract.validTo) {
        ctx.addIssue({
          code: 'custom',
          path: ['validTo'],
          message: `Không muộn hơn HĐ ${contract.code} (${contract.validTo})`,
        });
      }
    });
}

export type AddendumFormValues = z.input<ReturnType<typeof addendumSchema>>;
export type AddendumFormOutput = z.output<ReturnType<typeof addendumSchema>>;

/** Số phụ lục gợi ý: PL-01, PL-02… theo số phụ lục đã có của HĐ. */
export const suggestAddendumNumber = (count: number) => `PL-${String(count + 1).padStart(2, '0')}`;

export function addendumFormValues(
  a: ContractAddendum | undefined,
  fallback: { number: string; validFrom: string; validTo: string },
): AddendumFormValues {
  return {
    number: a?.number ?? fallback.number,
    kind: a?.kind ?? OFFER_KIND,
    validFrom: a?.validFrom ?? fallback.validFrom,
    validTo: a?.validTo ?? fallback.validTo,
    note: a?.note ?? '',
  };
}

export function toAddendumInput(v: AddendumFormOutput): ContractAddendumInput {
  return {
    number: v.number,
    kind: v.kind,
    validFrom: v.validFrom,
    validTo: v.validTo,
    note: v.note || undefined,
  };
}
