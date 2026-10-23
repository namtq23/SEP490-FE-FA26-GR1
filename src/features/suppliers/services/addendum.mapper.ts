import type { ContractAddendum, ContractAddendumInput } from './contract.types';
import type { ApiContractStatus } from './contract.mapper';

/** `ContractAddendumListItem` của BE (các trường FE dùng). */
export interface ApiAddendum {
  id: number;
  priceContractId: number;
  addendumNumber: string;
  kind: string;
  version: number;
  supersededBy: number | null;
  note: string | null;
  validFrom: string;
  validTo: string;
  documentUrl: string | null;
  status?: ApiContractStatus;
  priceCount?: number;
}

/** HĐ chưa tới ngày hiệu lực vẫn dùng được → FE xếp vào "Hiệu lực" (giống `contract.mapper`). */
const STATUS = {
  UPCOMING: 'active',
  ACTIVE: 'active',
  EXPIRING: 'expiring',
  EXPIRED: 'expired',
} as const;

export function toAddendum(a: ApiAddendum): ContractAddendum {
  return {
    id: String(a.id),
    contractId: String(a.priceContractId),
    number: a.addendumNumber,
    kind: a.kind,
    version: a.version,
    supersededBy: a.supersededBy === null ? null : String(a.supersededBy),
    validFrom: a.validFrom,
    validTo: a.validTo,
    note: a.note ?? undefined,
    documentUrl: a.documentUrl,
    status: a.status ? STATUS[a.status] : undefined,
    priceCount: a.priceCount,
  };
}

/** Body tạo/sửa phụ lục — `version`/`supersededBy` do BE tự đánh, FE không gửi. */
export const toAddendumBody = (input: ContractAddendumInput) => ({
  addendumNumber: input.number,
  kind: input.kind,
  validFrom: input.validFrom,
  validTo: input.validTo,
  note: input.note ?? null,
  documentUrl: input.documentUrl ?? null,
});
