import { z } from 'zod';
import { addDays, parseISODate, toISODate } from '@/lib/dates';
import type { Department, Id } from '@/types/common';
import {
  PRINCIPLE_KIND,
  type ContractFile,
  type ContractKind,
  type PriceContract,
  type PriceContractInput,
} from '../services/contract.types';

/**
 * Form HĐ giá (EXPERIENCE › ContractForm): số HĐ, loại, hiệu lực từ–đến, cờ "Đang đàm phán",
 * file scan PDF/ảnh ≤ 20MB (mock: chỉ lưu tên, dung lượng, loại).
 */

export const CONTRACT_FILE_MAX_BYTES = 20 * 1024 * 1024;
export const CONTRACT_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
/**
 * Loại HĐ không còn là enum trong code: danh mục `contract_kind` (Cấu hình › Loại hợp đồng) là nguồn
 * duy nhất. Form chỉ cần một tập con của dòng danh mục nên nhận kiểu cấu trúc, không phụ thuộc module
 * Cấu hình.
 */
export interface ContractKindOption {
  code: string;
  name: string;
  description?: string;
  /** Loại dành cho phụ lục (offer) — gắn vào HĐ nguyên tắc, không tạo HĐ riêng. */
  isAddendum: boolean;
  disabled?: boolean;
}

/** HĐ nguyên tắc là quy trình riêng của Lưu trú (ký khung rồi chào giá bằng phụ lục offer từng đợt). */
export const ACCOMMODATION_ONLY_KINDS = [PRINCIPLE_KIND] as const satisfies readonly ContractKind[];

/**
 * Loại chọn được ở form HĐ: bỏ loại phụ lục (chỉ gắn vào HĐ nguyên tắc) và loại đã khoá; bộ phận khác
 * Lưu trú không thấy HĐ nguyên tắc. Loại của HĐ đang sửa luôn được giữ lại để lưu không âm thầm đổi loại.
 */
export function contractKindsFor<T extends ContractKindOption>(
  kinds: readonly T[] | undefined,
  department: Department | null | undefined,
  current?: ContractKind,
): T[] {
  const hidden = ACCOMMODATION_ONLY_KINDS as readonly string[];
  return (kinds ?? []).filter(
    (k) =>
      k.code === current ||
      (!k.isAddendum &&
        !k.disabled &&
        (department === 'accommodation' || !hidden.includes(k.code))),
  );
}

/** Loại mặc định khi thêm HĐ mới — mã có trong danh mục mặc định của hệ thống. */
export const DEFAULT_CONTRACT_KIND = 'ANNUAL';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Ngày cuối của hiệu lực 12 tháng, tính cả ngày bắt đầu. */
export function annualContractEnd(validFrom: string): string {
  if (!ISO_DATE.test(validFrom)) return '';
  const anniversary = parseISODate(validFrom);
  anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
  return addDays(toISODate(anniversary), -1);
}

/**
 * Quy ước số HĐ: `<mã NCC>-<năm>-<số thứ tự 2 chữ số>`, vd `HGD-2026-01`.
 * Mã NCC viết hoa/số, năm 4 số, đuôi ≥ 2 số (HĐ thứ 100+ của một NCC vẫn hợp lệ).
 */
export const CONTRACT_CODE_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{4}-\d{2,}$/;
export const CONTRACT_CODE_HINT = 'vd HGD-2026-01 — <mã NCC>-<năm>-<số thứ tự>';
const CONTRACT_CODE_MESSAGE = 'Số HĐ theo mẫu <mã NCC>-<năm>-<số thứ tự>, vd HGD-2026-01';
export const CONTRACT_CODE_TAKEN = 'Số HĐ đã tồn tại ở NCC này — chọn số khác';

/** Số HĐ đầu tiên của một NCC trong năm — dùng khi chưa gọi được gợi ý từ BE. */
export const suggestContractCode = (supplierCode: string, year: number, seq = 1) =>
  `${supplierCode.toUpperCase()}-${year}-${String(seq).padStart(2, '0')}`;

export const contractFileSchema = z.object({
  name: z.string().min(1),
  sizeBytes: z.number().max(CONTRACT_FILE_MAX_BYTES, 'File tối đa 20MB'),
  pages: z.number().int().min(1),
  mimeType: z.enum(CONTRACT_FILE_TYPES, 'Chỉ nhận PDF hoặc ảnh JPG/PNG'),
  url: z.string().optional(),
});

export const contractSchema = z
  .object({
    code: z.string().trim().regex(CONTRACT_CODE_PATTERN, CONTRACT_CODE_MESSAGE),
    kind: z
      .string()
      .trim()
      .regex(/^[A-Z0-9_]{1,20}$/, 'Chọn loại HĐ'),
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
    kind: c?.kind ?? DEFAULT_CONTRACT_KIND,
    validFrom: c?.validFrom ?? '',
    validTo: c?.validTo ?? '',
    negotiating: c?.negotiating ?? false,
    file,
    note: c?.note ?? '',
  };
}

/** Dung lượng "2,4 MB" / "860 KB" — đã chuyển sang `@/lib/format` để dùng chung với file bảng giá. */
export { formatFileSize } from '@/lib/format';
