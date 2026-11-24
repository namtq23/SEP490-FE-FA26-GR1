import type { ServiceType } from '@/types/common';
import type { ContractStatus } from '../services/contract.types';
import type { SupplierSummary } from '../services/supplier-view.types';
import type { SupplierStatus } from '../services/supplier.types';

/** Bộ lọc danh sách NCC (ghi lên URL): tìm, loại, khu vực, trạng thái HĐ hiện hành ("none" = chưa có HĐ). */
export interface SupplierListFilter {
  q: string;
  type: ServiceType | 'all';
  region: string;
  contract: ContractStatus | 'none' | 'all';
  /** Đang dùng / Ngừng. */
  status?: SupplierStatus | 'all';
  /** Lọc theo điểm đánh giá gần nhất. */
  rating?: 'all' | 'recommended' | 'conditional' | 'not_recommended' | 'none';
}

export const SUPPLIER_LIST_DEFAULTS = {
  q: '',
  type: 'all',
  region: 'all',
  contract: 'all',
  status: 'all',
  rating: 'all',
} as const;

/** Bỏ dấu + chữ thường để tìm "son tra" ra "Sơn Trà". */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function filterSuppliers(rows: SupplierSummary[], f: SupplierListFilter): SupplierSummary[] {
  const q = normalizeText(f.q);
  return rows.filter((r) => {
    const s = r.supplier;
    if (f.type !== 'all' && s.type !== f.type) return false;
    if (f.status && f.status !== 'all' && s.status !== f.status) return false;
    if (f.region !== 'all' && s.regionId !== f.region) return false;
    if (f.contract === 'none' && r.currentContract) return false;
    if (f.contract !== 'all' && f.contract !== 'none' && r.currentContract?.status !== f.contract)
      return false;
    if (f.rating && f.rating !== 'all') {
      const score = r.latestSurvey?.score ?? null;
      if (f.rating === 'none' && score !== null) return false;
      if (f.rating === 'recommended' && (score === null || score < 4)) return false;
      if (f.rating === 'conditional' && (score === null || score < 3 || score >= 4)) return false;
      if (f.rating === 'not_recommended' && (score === null || score >= 3)) return false;
    }
    if (q) {
      const hay = normalizeText(
        [s.name, s.code, s.nameEn, s.nameZh, s.taxCode, r.regionName, r.currentContract?.code]
          .filter(Boolean)
          .join(' '),
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
