import type { Currency, FocPolicy, Id } from '@/types/common';
import type { Supplier, SupplierContact } from '@/features/suppliers/services/supplier.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';

/**
 * Giá gốc của một mục dịch vụ để sinh ô giá: `base` = NET phân khúc Đông Á mùa Thu–Đông 2026.
 * Phân khúc/mùa khác nhân hệ số rồi làm tròn (nghìn VND / 0,5 USD).
 */
export interface PricingBase {
  base: number;
  /** Phụ thu phòng đơn (Đông Á, Thu–Đông 2026). */
  ss?: number;
  foc?: FocPolicy;
  /** Giá km phát sinh (xe). */
  km?: number;
  /** Có offer: giá chung = NET / (1 − offerPct). */
  offerPct?: number;
}

export type SeedItem = ServiceItem & { pricing: PricingBase };

export interface SupplierSeed {
  supplier: Supplier;
  currency: Currency;
  items: SeedItem[];
}

export const SEED_CREATED_AT = '2025-06-01T08:00:00.000Z';

export function contact(
  id: Id,
  name: string,
  extra: Omit<Partial<SupplierContact>, 'id' | 'name'> = {},
): SupplierContact {
  return { id, name, isPrimary: true, ...extra };
}

export function makeSupplier(
  partial: Omit<Supplier, 'createdAt' | 'updatedAt' | 'createdBy' | 'status' | 'address'> &
    Partial<Pick<Supplier, 'createdBy' | 'status' | 'address'>>,
): Supplier {
  return {
    status: 'active',
    address: '',
    createdBy: 'u-lan',
    createdAt: SEED_CREATED_AT,
    updatedAt: SEED_CREATED_AT,
    ...partial,
  };
}
