import type { Id } from '@/types/common';
import type { RateEntry } from '@/features/rates/services/rate.types';
import type { QuotationItem } from '../../services/quotation.types';

type Rate = Pick<RateEntry, 'serviceType' | 'supplierId' | 'starTierId'>;

/**
 * #175 — Hạng sao "chuẩn" của báo giá: hạng của khách sạn đã có ở ngày đang thêm (mọi phương án),
 * chưa có thì của mọi khách sạn trong báo giá. Hạng tra từ Kho giá theo NCC; không tra được → rỗng.
 */
export function referenceTiers(items: QuotationItem[], dayNo: number, rates: Rate[]): Set<Id> {
  const tierOf = new Map<Id, Id>();
  for (const r of rates)
    if (r.serviceType === 'hotel' && r.starTierId) tierOf.set(r.supplierId, r.starTierId);
  const tiers = (list: QuotationItem[]) =>
    new Set(
      list
        .filter((i) => i.serviceType === 'hotel' && i.supplierId && tierOf.has(i.supplierId))
        .map((i) => tierOf.get(i.supplierId!)!),
    );
  const sameDay = tiers(items.filter((i) => i.dayNo === dayNo));
  return sameDay.size ? sameDay : tiers(items);
}

/** Chip hạng sao: chỉ các hạng có trong danh sách khách sạn đang hiện, kèm số lượng. */
export function tierCounts(rates: Rate[]): { id: Id | 'none'; count: number }[] {
  const counts = new Map<Id | 'none', number>();
  for (const r of rates)
    if (r.serviceType === 'hotel') {
      const key = r.starTierId ?? 'none';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  return [...counts].map(([id, count]) => ({ id, count }));
}

/** Lọc hạng chỉ áp cho khách sạn; dịch vụ khác giữ nguyên. Bộ lọc rỗng = mọi hạng. */
export function matchesTier(entry: Rate, filter: Set<Id | 'none'>): boolean {
  if (entry.serviceType !== 'hotel' || filter.size === 0) return true;
  return filter.has(entry.starTierId ?? 'none');
}

/** Khách sạn đang chọn khác hạng với hạng chuẩn của báo giá (để cảnh báo, không chặn). */
export function offTierHotels<T extends Rate>(selected: T[], reference: Set<Id>): T[] {
  if (!reference.size) return [];
  return selected.filter((e) => e.serviceType === 'hotel' && (!e.starTierId || !reference.has(e.starTierId)));
}
