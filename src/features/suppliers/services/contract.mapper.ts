import type { Id } from '@/types/common';
import { DEFAULT_CONTRACT_KIND } from '../utils/contract-schema';
import type { ContractKind, ContractStatus, PriceContractInput } from './contract.types';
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
  kind: ContractKind;
  negotiating: boolean;
  note: string | null;
}

/** HĐ chưa tới ngày hiệu lực vẫn dùng được để lập bảng giá → FE xếp vào "Hiệu lực". */
const STATUS: Record<ApiContractStatus, ContractStatus> = {
  UPCOMING: 'active',
  ACTIVE: 'active',
  EXPIRING: 'expiring',
  EXPIRED: 'expired',
};

/**
 * HĐ BE → `ContractView`. `kind` là **mã** danh mục `contract_kind` (BE-PRC-29) nên đi thẳng qua,
 * không map enum nữa; nhãn do `contractKindLabel` tra từ danh mục.
 */
export function toContractView(c: ApiContract): ContractView {
  const fileName = c.documentUrl
    ? decodeURIComponent(c.documentUrl.split('/').pop()?.split('?')[0] || 'hop-dong.pdf')
    : undefined;
  return {
    id: String(c.id),
    supplierId: String(c.supplierId),
    code: c.contractNumber,
    kind: c.kind ?? DEFAULT_CONTRACT_KIND,
    validFrom: c.validFrom,
    validTo: c.validTo,
    negotiating: c.negotiating ?? false,
    note: c.note ?? undefined,
    file: c.documentUrl
      ? {
          name: fileName ?? 'hop-dong.pdf',
          sizeBytes: 0,
          pages: 1,
          mimeType: /\.png(?:\?|$)/i.test(c.documentUrl)
            ? 'image/png'
            : /\.jpe?g(?:\?|$)/i.test(c.documentUrl)
              ? 'image/jpeg'
              : 'application/pdf',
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
    kind: input.kind,
    validFrom: input.validFrom,
    validTo: input.validTo,
    negotiating: input.negotiating,
    note: input.note ?? null,
    ...(docUrl !== undefined ? { documentUrl: docUrl } : {}),
  };
};

export const contractQuery = (supplierId?: Id) => ({ supplierId, pageSize: 100 });
