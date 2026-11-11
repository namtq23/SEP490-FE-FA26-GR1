import { httpClient } from '@/lib/http-client';
import type { PriceSheetRow } from './price-sheet-view.types';

/** `DirectPriceSheet` của BE: giá visa/cảnh điểm nhập trực tiếp, gom theo NCC + hợp đồng + mùa + hiệu lực. */
export interface ApiDirectSheet {
  id: string;
  origin: 'direct';
  serviceType: 'visa' | 'attraction';
  supplierId: number;
  supplierName: string;
  supplierCode: string;
  supplierCountryId: number | null;
  contractId: number | null;
  contractCode: string | null;
  seasonId: number | null;
  seasonName: string | null;
  validFrom: string;
  validTo: string;
  priceCount: number;
  status: 'APPROVED' | 'EXPIRED';
  updatedAt: string;
}

/** Trang nhập giá của dòng trực tiếp: mỗi NCC một trang, không có trang chi tiết riêng theo dòng. */
export const directSheetHref = (r: Pick<ApiDirectSheet, 'serviceType' | 'supplierId'>) =>
  r.serviceType === 'visa' ? `/price-sheets/visa/${r.supplierId}` : `/price-sheets/attractions/${r.supplierId}`;

/**
 * Dòng danh sách Bảng giá cho giá trực tiếp: luôn "Đã duyệt" (hết hạn khi quá ngày), không có HĐ/mùa bắt buộc.
 * Dựng thành `PriceSheetRow` để dùng chung bộ lọc, tab trạng thái và bảng của danh sách.
 */
export function toDirectSheetRow(r: ApiDirectSheet): PriceSheetRow {
  const status = r.status === 'APPROVED' ? 'approved' : 'expired';
  return {
    origin: 'direct',
    href: directSheetHref(r),
    priceCount: r.priceCount,
    sheet: {
      id: r.id,
      supplierId: String(r.supplierId),
      contractId: r.contractId === null ? '' : String(r.contractId),
      seasonId: r.seasonId === null ? '' : String(r.seasonId),
      serviceType: r.serviceType,
      currency: r.serviceType === 'visa' ? 'USD' : 'VND',
      version: 1,
      status,
      createdBy: '',
      createdAt: r.updatedAt,
      updatedAt: r.updatedAt,
      approvedAt: r.updatedAt,
      effectiveFrom: r.validFrom,
      effectiveTo: r.validTo,
    },
    supplierName: r.supplierName,
    supplierCode: r.supplierCode,
    regionId: r.supplierCountryId === null ? '' : String(r.supplierCountryId),
    contractCode: r.contractCode ?? '—',
    contractStatus: 'active',
    seasonName: r.seasonName ?? `Quanh năm ${r.validFrom.slice(0, 4)}`,
    progress: { filled: r.priceCount, total: r.priceCount },
  };
}

export const directSheetsApi = {
  list: async (): Promise<PriceSheetRow[]> =>
    (await httpClient.get<ApiDirectSheet[]>('/price-sheets/direct-prices')).map(toDirectSheetRow),
};
