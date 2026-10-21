import type { Id } from '@/types/common';
import type { ContractStatus, PriceContractInput } from './contract.types';
import type { ContractView } from './supplier-view.types';

export type ApiContractStatus = 'UPCOMING' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED';

/** `PriceContractListItem` / `PriceContractDetail` của BE (các trường FE dùng). */
export interface ApiContract {
  id: number;
  supplierId: number;
  recordedBy: number | null;
  contractNumber: string;
  validFrom: string;
  validTo: string;
  documentUrl: string | null;
  status: ApiContractStatus;
  daysToExpiry: number;
}

/** HĐ chưa tới ngày hiệu lực vẫn dùng được để lập bảng giá → FE xếp vào "Hiệu lực". */
const STATUS: Record<ApiContractStatus, ContractStatus> = {
  UPCOMING: 'active',
  ACTIVE: 'active',
  EXPIRING: 'expiring',
  EXPIRED: 'expired',
};

/**
 * HĐ BE → `ContractView`. Loại HĐ, cờ đàm phán, ghi chú chưa có cột ở BE/DB
 * (BE-PRC-27 sau gói schema đợt 2): đọc về giá trị mặc định. File scan lưu ở `documentUrl`.
 */
export function toContractView(c: ApiContract): ContractView {
  const fileName = c.documentUrl
    ? decodeURIComponent(c.documentUrl.split('/').pop()?.split('?')[0] || 'hop-dong.pdf')
    : undefined;
  return {
    id: String(c.id),
    supplierId: String(c.supplierId),
    code: c.contractNumber,
    kind: 'annual',
    validFrom: c.validFrom,
    validTo: c.validTo,
    negotiating: false,
    file: c.documentUrl
      ? {
          name: fileName ?? 'hop-dong.pdf',
          sizeBytes: 0,
          pages: 1,
          mimeType: 'application/pdf',
          url: c.documentUrl,
        }
      : undefined,
    documentUrl: c.documentUrl,
    createdBy: c.recordedBy === null ? '' : String(c.recordedBy),
    createdAt: '',
    status: STATUS[c.status],
    daysLeft: c.daysToExpiry,
  };
}

/** Body tạo/sửa HĐ: chỉ các cột BE có. */
export const toContractBody = (input: PriceContractInput) => {
  const docUrl = input.file?.url ?? input.documentUrl;
  return {
    contractNumber: input.code,
    validFrom: input.validFrom,
    validTo: input.validTo,
    ...(docUrl !== undefined ? { documentUrl: docUrl } : {}),
  };
};

export const contractQuery = (supplierId?: Id) => ({ supplierId, pageSize: 100 });
