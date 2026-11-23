import { httpClient } from '@/lib/http-client';
import type { PriceSheetStatus } from '@/features/price-sheets/services/price-sheet.types';
import type { Id } from '@/types/common';
import type { RateVersion } from './rate.types';

/** Một phiên bản từ `GET /price-sheets/suppliers/:id/versions` (UC-K03). */
export interface ApiPriceSheetVersion {
  sheetId: number;
  seasonId: number;
  seasonName: string;
  version: number;
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'RETURNED' | 'EXPIRED';
  effectiveFrom: string | null;
  effectiveTo: string | null;
  contractCode: string;
  addendumLabel: string | null;
  approvedBy: number | null;
  approvedByName: string | null;
  approvedAt: string | null;
  superseded: boolean;
}

export function toRateVersion(v: ApiPriceSheetVersion): RateVersion {
  return {
    sheetId: String(v.sheetId),
    seasonId: String(v.seasonId),
    version: v.version,
    status: v.status.toLowerCase() as PriceSheetStatus,
    effectiveFrom: v.effectiveFrom ?? undefined,
    effectiveTo: v.effectiveTo ?? undefined,
    approvedBy: v.approvedBy == null ? undefined : String(v.approvedBy),
    approvedAt: v.approvedAt ?? undefined,
    seasonName: v.seasonName,
    contractCode: v.contractCode,
    addendumLabel: v.addendumLabel ?? undefined,
    approvedByName: v.approvedByName ?? undefined,
    superseded: v.superseded,
  };
}

/** Lịch sử phiên bản bảng giá theo NCC; BE đã sắp mới nhất trước và ẩn bản nháp với Sale. */
export async function getRateVersions(supplierId: Id): Promise<RateVersion[]> {
  const rows = await httpClient.get<ApiPriceSheetVersion[]>(`/price-sheets/suppliers/${supplierId}/versions`);
  if (!Array.isArray(rows)) throw new Error('Dữ liệu lịch sử phiên bản không đúng định dạng');
  return rows.map(toRateVersion);
}
