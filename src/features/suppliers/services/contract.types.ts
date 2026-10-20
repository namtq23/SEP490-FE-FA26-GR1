import type { Id, ISODate, ISODateTime } from '@/types/common';

/** Đang đàm phán → Hiệu lực → Sắp hết hạn (≤30 ngày) → Hết hạn (state-machines.md). Tính từ ngày. */
export type ContractStatus = 'negotiating' | 'active' | 'expiring' | 'expired';

export type ContractKind = 'annual' | 'seasonal' | 'promotion';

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

export const CONTRACT_KIND_LABELS: Record<ContractKind, string> = {
  annual: 'Hợp đồng năm',
  seasonal: 'Hợp đồng mùa',
  promotion: 'Phụ lục ưu đãi',
};
