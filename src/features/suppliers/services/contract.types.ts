import type { Id, ISODate, ISODateTime } from '@/types/common';

/** Đang đàm phán → Hiệu lực → Sắp hết hạn (≤30 ngày) → Hết hạn (state-machines.md). Tính từ ngày. */
export type ContractStatus = 'negotiating' | 'active' | 'expiring' | 'expired';

/**
 * Loại HĐ = **mã** của một dòng trong danh mục `contract_kind` (Cấu hình › Loại hợp đồng), vd
 * `ANNUAL`, `PRINCIPLE`, `OFFER`. Không còn là enum cứng vì bộ phận Lưu trú tự thêm loại mới;
 * nhãn hiển thị lấy từ danh mục qua `contractKindLabel`.
 */
export type ContractKind = string;

/** Loại HĐ nguyên tắc — HĐ khung, giá chốt bằng phụ lục offer (dùng để bật nút thêm phụ lục). */
export const PRINCIPLE_KIND = 'PRINCIPLE';
/** Loại phụ lục offer — NCC chào giá ưu đãi cho một khoảng thời gian của HĐ nguyên tắc. */
export const OFFER_KIND = 'OFFER';

export interface ContractFile {
  name: string;
  sizeBytes: number;
  pages: number;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  url?: string;
}

export interface PriceContract {
  id: Id;
  supplierId: Id;
  /** Số HĐ, vd "FUR-2026-07". */
  code: string;
  kind: ContractKind;
  validFrom: ISODate;
  validTo: ISODate;
  /** Cờ "Đang đàm phán": bảng giá chỉ lưu nháp, chưa gửi duyệt được. */
  negotiating: boolean;
  file?: ContractFile;
  documentUrl?: string | null;
  note?: string;
  createdBy: Id;
  createdAt: ISODateTime;
}

export type PriceContractInput = Omit<PriceContract, 'id' | 'createdAt' | 'createdBy'>;

/**
 * Phụ lục của HĐ (BE-PRC-29). HĐ nguyên tắc chỉ ký khung một lần; mỗi đợt NCC chào giá ưu đãi cho một
 * khoảng thời gian là **một phụ lục offer** gắn vào chính HĐ đó, không tạo HĐ mới. Cùng (HĐ, loại) thì
 * `version` tăng dần, bản cũ trỏ `supersededBy` sang bản mới nên so sánh các đợt rất gọn.
 */
export interface ContractAddendum {
  id: Id;
  contractId: Id;
  /** Số phụ lục, vd "PL-01". */
  number: string;
  /** Mã loại phụ lục trong danh mục (`OFFER`, `PROMOTION`…) — loại có `isAddendum`. */
  kind: ContractKind;
  version: number;
  /** id phụ lục version mới đã thay thế bản này; null = bản đang dùng. */
  supersededBy?: Id | null;
  validFrom: ISODate;
  validTo: ISODate;
  note?: string;
  documentUrl?: string | null;
  /** Trạng thái tính từ ngày, như HĐ. */
  status?: ContractStatus;
  /** Số bảng giá/giá gắn phụ lục này — chặn xoá khi > 0. */
  priceCount?: number;
}

export type ContractAddendumInput = Pick<
  ContractAddendum,
  'number' | 'kind' | 'validFrom' | 'validTo' | 'note' | 'documentUrl'
>;

/** Phụ lục đang dùng (chưa bị version mới thay thế) của một loại. */
export const isCurrentAddendum = (a: ContractAddendum) => !a.supersededBy;

/**
 * Nhãn loại HĐ: ưu tiên tên trong danh mục; chưa tải xong thì hiện chính mã để không ra ô trống.
 * `kinds` là danh sách từ `useContractKinds()`.
 */
export function contractKindLabel(
  kinds: readonly { code: string; name: string }[] | undefined,
  code: ContractKind,
): string {
  return kinds?.find((k) => k.code === code)?.name ?? code;
}
