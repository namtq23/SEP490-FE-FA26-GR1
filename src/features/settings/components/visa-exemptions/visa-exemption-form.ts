import { z } from 'zod';
import type { VisaExemptionInput, VisaExemptionItem } from '../../services/visa-exemptions.api';

export const ALL_NATIONALITIES = 'ALL';

export const visaExemptionSchema = z.object({
  administrativeAreaId: z.string().min(1, 'Chọn khu vực'),
  /** `ALL` = mọi quốc tịch. */
  nationalityCountryId: z.string().min(1, 'Chọn quốc tịch khách'),
  documentType: z.enum(['BORDER_PASS', 'OTHER']),
  maxStayDays: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+$/.test(v) && +v >= 1 && +v <= 365), 'Số ngày từ 1 đến 365'),
  note: z.string().trim().max(300, 'Ghi chú tối đa 300 ký tự'),
});

export type VisaExemptionFormValues = z.input<typeof visaExemptionSchema>;
export type VisaExemptionFormOutput = z.output<typeof visaExemptionSchema>;

export const visaExemptionFormValues = (e?: VisaExemptionItem): VisaExemptionFormValues => ({
  administrativeAreaId: e?.administrativeAreaId ?? '',
  nationalityCountryId: e ? (e.nationalityCountryId ?? ALL_NATIONALITIES) : '',
  documentType: e?.documentType ?? 'BORDER_PASS',
  maxStayDays: e?.maxStayDays ? String(e.maxStayDays) : '',
  note: e?.note ?? '',
});

export const toVisaExemptionInput = (v: VisaExemptionFormOutput): VisaExemptionInput => ({
  administrativeAreaId: v.administrativeAreaId,
  nationalityCountryId: v.nationalityCountryId === ALL_NATIONALITIES ? undefined : v.nationalityCountryId,
  documentType: v.documentType,
  maxStayDays: v.maxStayDays ? Number(v.maxStayDays) : undefined,
  note: v.note || undefined,
});
