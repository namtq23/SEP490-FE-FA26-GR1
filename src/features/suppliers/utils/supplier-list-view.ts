import type { ServiceType } from '@/types/common';
import type { SupplierSummary } from '../services/supplier-view.types';

export type SupplierView = 'group' | 'list';
export type SupplierSort = 'name' | 'updated-desc' | 'updated-asc';

export const SUPPLIER_SORT_LABELS: Record<SupplierSort, string> = {
  name: 'Tên A–Z',
  'updated-desc': 'Cập nhật mới nhất',
  'updated-asc': 'Cập nhật cũ nhất',
};

/** Tên nhóm khi xem gộp: "Nhà cung cấp Lưu trú", "Nhà cung cấp Cảnh điểm"… */
export const SUPPLIER_GROUP_LABELS: Record<ServiceType, string> = {
  hotel: 'Lưu trú',
  vehicle: 'Xe',
  restaurant: 'Nhà hàng',
  attraction: 'Cảnh điểm',
  visa: 'Visa',
};

export const parseView = (v: string | null): SupplierView => (v === 'list' ? 'list' : 'group');

/** Cách xem lần trước của người dùng (giữ khi rời trang rồi quay lại). Trình duyệt chặn lưu trữ → null. */
const VIEW_KEY = 'bbk:suppliers:view';
export function storedView(): string | null {
  try {
    return localStorage.getItem(VIEW_KEY);
  } catch {
    return null;
  }
}
export function storeView(view: SupplierView) {
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Không lưu được (chế độ riêng tư…) → lần sau về mặc định.
  }
}
export const parseSort = (v: string | null): SupplierSort =>
  v === 'updated-desc' || v === 'updated-asc' ? v : 'name';

export function sortSuppliers(rows: SupplierSummary[], sort: SupplierSort): SupplierSummary[] {
  const out = [...rows];
  if (sort === 'name') return out.sort((a, b) => a.supplier.name.localeCompare(b.supplier.name, 'vi'));
  const dir = sort === 'updated-desc' ? -1 : 1;
  return out.sort((a, b) => dir * a.lastActivityAt.localeCompare(b.lastActivityAt));
}
