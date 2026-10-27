import { toUsd } from '@/lib/money';
import type { Id } from '@/types/common';
import type { RateEntry, RateValidity } from '../services/rate.types';
import { DEFAULT_EXCHANGE_RATE } from './rate-compare';

/**
 * Kho giá "Theo NCC" (CAP-20): gộp ô giá thành 1 dòng / NCC, mở rộng ra các mục dịch vụ.
 * Mỗi (mục × phân khúc) lấy ô áp dụng cho ngày dùng; không có thì lấy mùa gần nhất (gắn cờ).
 */

const VALIDITY_RANK: Record<RateValidity, number> = { valid: 0, upcoming: 1, expired: 2 };

/**
 * Ô áp dụng cho ngày dùng trong các ô cùng (mục × phân khúc):
 * Còn hiệu lực > Sắp áp dụng sớm nhất > Hết hiệu lực gần nhất.
 */
export function pickApplicable(entries: readonly RateEntry[]): RateEntry | undefined {
  return [...entries].sort((a, b) => {
    const rank = VALIDITY_RANK[a.validity] - VALIDITY_RANK[b.validity];
    if (rank !== 0) return rank;
    if (a.validity === 'upcoming') return a.validFrom.localeCompare(b.validFrom);
    if (a.validity === 'expired') return b.validTo.localeCompare(a.validTo);
    return b.sheetVersion - a.sheetVersion;
  })[0];
}

export interface GroupedItem {
  serviceItemId: Id;
  serviceName: string;
  serviceCode: string;
  /** Ô áp dụng theo phân khúc (id phân khúc → ô). */
  bySegment: Record<Id, RateEntry>;
  /** Ô đại diện (phân khúc tham chiếu, hoặc phân khúc đầu có giá) — PT đơn, FOC, km, hiệu lực. */
  primary: RateEntry;
}

export interface SegmentLow {
  entry: RateEntry;
  usd: number;
}

export interface SupplierGroup {
  supplierId: Id;
  supplierName: string;
  serviceType: RateEntry['serviceType'];
  regionId: Id;
  starTierId?: Id;
  items: GroupedItem[];
  /** Giá NET thấp nhất theo phân khúc ("từ …"); null = không có giá được tính. */
  lowest: Record<Id, SegmentLow | null>;
  /** Có ít nhất một ô còn hiệu lực vào ngày dùng. */
  hasValid: boolean;
  /** Ô hết hiệu lực/sắp áp dụng gần nhất khi NCC không có giá còn hiệu lực. */
  fallback?: RateEntry;
}

export interface GroupOptions {
  /** Thứ tự cột phân khúc. */
  segmentIds: Id[];
  /** "Chỉ còn hiệu lực": giá "từ" chỉ tính ô còn hiệu lực. */
  onlyValid: boolean;
  /** Phân khúc tham chiếu (đang lọc / đang so) — sắp mục và chọn ô đại diện. */
  referenceSegmentId?: Id;
  exchangeRate?: number;
}

const usdOf = (e: RateEntry, rate: number) => toUsd(e.net, e.currency, rate);

function groupItems(entries: RateEntry[], opts: GroupOptions, rate: number): GroupedItem[] {
  const byItem = new Map<Id, RateEntry[]>();
  for (const e of entries) byItem.set(e.serviceItemId, [...(byItem.get(e.serviceItemId) ?? []), e]);
  const items: GroupedItem[] = [];
  for (const [serviceItemId, cells] of byItem) {
    const bySegment: Record<Id, RateEntry> = {};
    for (const segmentId of opts.segmentIds) {
      const picked = pickApplicable(cells.filter((c) => c.segmentId === segmentId || c.segmentId === 'all'));
      if (picked) bySegment[segmentId] = picked;
    }
    const ref = opts.referenceSegmentId ? bySegment[opts.referenceSegmentId] : undefined;
    const primary = ref ?? opts.segmentIds.map((s) => bySegment[s]).find(Boolean);
    if (!primary) continue;
    items.push({
      serviceItemId,
      serviceName: primary.serviceName,
      serviceCode: primary.serviceCode,
      bySegment,
      primary,
    });
  }
  // Rẻ trước theo phân khúc tham chiếu (hạng phòng thấp → cao).
  return items.sort(
    (a, b) =>
      usdOf(a.primary, rate) - usdOf(b.primary, rate) || a.serviceName.localeCompare(b.serviceName, 'vi'),
  );
}

function lowestBySegment(items: GroupedItem[], opts: GroupOptions, rate: number) {
  const lowest: Record<Id, SegmentLow | null> = {};
  for (const segmentId of opts.segmentIds) {
    let best: SegmentLow | null = null;
    for (const item of items) {
      const e = item.bySegment[segmentId];
      if (!e || (opts.onlyValid && e.validity !== 'valid')) continue;
      const usd = usdOf(e, rate);
      if (!best || usd < best.usd) best = { entry: e, usd };
    }
    lowest[segmentId] = best;
  }
  return lowest;
}

/** Gộp ô Kho giá theo NCC. NCC có giá còn hiệu lực đứng trước, rồi theo tên. */
export function groupRatesBySupplier(entries: readonly RateEntry[], opts: GroupOptions): SupplierGroup[] {
  const rate = opts.exchangeRate ?? DEFAULT_EXCHANGE_RATE;
  const bySupplier = new Map<Id, RateEntry[]>();
  for (const e of entries) bySupplier.set(e.supplierId, [...(bySupplier.get(e.supplierId) ?? []), e]);
  const groups: SupplierGroup[] = [];
  for (const [supplierId, cells] of bySupplier) {
    const items = groupItems(cells, opts, rate);
    if (!items.length) continue;
    const first = cells[0];
    const hasValid = items.some((i) => Object.values(i.bySegment).some((e) => e.validity === 'valid'));
    groups.push({
      supplierId,
      supplierName: first.supplierName,
      serviceType: first.serviceType,
      regionId: first.regionId,
      starTierId: first.starTierId,
      items,
      lowest: lowestBySegment(items, opts, rate),
      hasValid,
      fallback: hasValid ? undefined : pickApplicable(items.map((i) => i.primary)),
    });
  }
  return groups.sort(
    (a, b) => Number(b.hasValid) - Number(a.hasValid) || a.supplierName.localeCompare(b.supplierName, 'vi'),
  );
}

/** Mặc định "Theo NCC" khi lọc đúng 1 loại dịch vụ; còn lại "Theo ô giá". */
export type RateView = 'supplier' | 'cell';
export function defaultRateView(typeFilter: string | undefined, all: string): RateView {
  return typeFilter && typeFilter !== all ? 'supplier' : 'cell';
}
