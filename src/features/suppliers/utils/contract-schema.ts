import { z } from 'zod';
import type { Id } from '@/types/common';
import type {
  ContractFile,
  ContractKind,
  PriceContract,
  PriceContractInput,
} from '../services/contract.types';

/**
 * Form HĐ giá (EXPERIENCE › ContractForm): số HĐ, loại, hiệu lực từ–đến, cờ "Đang đàm phán",
 * file scan PDF/ảnh ≤ 20MB (mock: chỉ lưu tên, dung lượng, loại).
 */

export const CONTRACT_FILE_MAX_BYTES = 20 * 1024 * 1024;
export const CONTRACT_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const CONTRACT_KINDS = ['annual', 'seasonal', 'promotion'] as const satisfies readonly ContractKind[];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const contractFileSchema = z.object({
  name: z.string().min(1),
  sizeBytes: z.number().max(CONTRACT_FILE_MAX_BYTES, 'File tối đa 20MB'),
  pages: z.number().int().min(1),
  mimeType: z.enum(CONTRACT_FILE_TYPES, 'Chỉ nhận PDF hoặc ảnh JPG/PNG'),
  url: z.string().optional(),
});

export const contractSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Z0-9][A-Z0-9-]{3,23}$/, 'Số HĐ gồm chữ in hoa, số, gạch ngang (vd STT-2026-01)'),
    kind: z.enum(CONTRACT_KINDS, 'Chọn loại HĐ'),
    validFrom: z.string().regex(ISO_DATE, 'Chọn ngày bắt đầu hiệu lực'),
    validTo: z.string().regex(ISO_DATE, 'Chọn ngày hết hiệu lực'),
    negotiating: z.boolean(),
    file: contractFileSchema.nullable(),
    note: z.string().trim().max(300, 'Ghi chú tối đa 300 ký tự'),
  })
  .refine((v) => !v.validFrom || !v.validTo || v.validTo >= v.validFrom, {
    path: ['validTo'],
    message: 'Ngày hết hiệu lực phải sau ngày bắt đầu',
  });

export type ContractFormValues = z.infer<typeof contractSchema>;

/** File người dùng chọn → metadata lưu trong mock (số trang ước theo dung lượng PDF; ảnh = 1 trang). */
export function describeContractFile(file: {
  name: string;
  size: number;
  type: string;
}): ContractFile | string {
  if (!(CONTRACT_FILE_TYPES as readonly string[]).includes(file.type)) return 'Chỉ nhận PDF hoặc ảnh JPG/PNG';
  if (file.size > CONTRACT_FILE_MAX_BYTES) return 'File tối đa 20MB';
  const pages = file.type === 'application/pdf' ? Math.max(1, Math.round(file.size / 200_000)) : 1;
  return { name: file.name, sizeBytes: file.size, pages, mimeType: file.type as ContractFile['mimeType'] };
}

export function toContractInput(v: ContractFormValues, supplierId: Id): PriceContractInput {
  return {
    supplierId,
    code: v.code.trim(),
    kind: v.kind,
    validFrom: v.validFrom,
    validTo: v.validTo,
    negotiating: v.negotiating,
    file: v.file ?? undefined,
    documentUrl: v.file?.url ?? undefined,
    note: v.note.trim() || undefined,
  };
}

export function toContractValues(c?: PriceContract): ContractFormValues {
  const file =
    c?.file ??
    (c?.documentUrl
      ? {
          name: decodeURIComponent(c.documentUrl.split('/').pop()?.split('?')[0] || 'hop-dong.pdf'),
          sizeBytes: 0,
          pages: 1,
          mimeType: 'application/pdf' as const,
          url: c.documentUrl,
        }
      : null);
  return {
    code: c?.code ?? '',
    kind: c?.kind ?? 'annual',
    validFrom: c?.validFrom ?? '',
    validTo: c?.validTo ?? '',
    negotiating: c?.negotiating ?? false,
    file,
    note: c?.note ?? '',
  };
}

/** Dung lượng "2,4 MB" / "860 KB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
