import type { ServiceType } from '@/types/common';
import type { PriceSheetRow } from '../services/price-sheet-view.types';
import type { PriceSheetStatus } from '../services/price-sheet.types';

export interface SheetListFilter {
  q: string;
  season: string;
  type: ServiceType | '';
  status: PriceSheetStatus | '';
}

/** Lọc danh sách bảng giá phía client (tab trạng thái đếm trên kết quả đã lọc tìm/mùa/loại). */
export function filterSheetRows(rows: PriceSheetRow[], f: Omit<SheetListFilter, 'status'>): PriceSheetRow[] {
  const q = f.q.trim().toLowerCase();
  return rows
    .filter((r) => !f.season || r.sheet.seasonId === f.season)
    .filter((r) => !f.type || r.sheet.serviceType === f.type)
    .filter((r) => !q || `${r.supplierName} ${r.supplierCode} ${r.contractCode}`.toLowerCase().includes(q));
}

export function countByStatus(rows: PriceSheetRow[]): Record<PriceSheetStatus | 'all', number> {
  const counts = { all: rows.length, draft: 0, pending: 0, returned: 0, approved: 0, expired: 0 };
  rows.forEach((r) => (counts[r.sheet.status] += 1));
  return counts;
}
