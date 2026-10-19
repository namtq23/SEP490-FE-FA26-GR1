import type { Id, ISODateTime } from '@/types/common';
import type { OptionCode, PaxTier, Quotation, QuotationItem, RateChoice } from '../services/quotation.types';
import { computeQuotation } from './pricing';
import type { PricingContext } from './pricing.types';
import { replaceWithChoice } from './swap';

/**
 * Bậc số khách (CAP-23). Mỗi bậc tính tại mức khách trả tiền THẤP NHẤT của bậc (bảo thủ):
 *  - FOC đoàn theo chính sách báo giá (mặc định 1 FOC / 15 khách trả tiền);
 *  - dịch vụ theo người (ăn, vé, visa) × tổng người; phòng = ⌈tổng người / 2⌉ phòng đôi, FOC NCC tính lại;
 *  - dịch vụ theo đoàn (xe) giữ số chuyến, chia đều cho khách trả tiền; xe tự đổi loại ghế theo
 *    tổng người + HDV nếu Kho giá có giá cùng tuyến, không có thì gắn cờ;
 *  - quy tắc giá xét theo cỡ đoàn của từng bậc (bộ tính chạy lại trên báo giá của bậc).
 */
export const DEFAULT_PAX_TIERS: PaxTier[] = [
  { min: 10, max: 14 },
  { min: 15, max: 19 },
  { min: 20, max: 24 },
  { min: 25, max: 29 },
];
export const DEFAULT_FOC_PER_PAYING = 15;
export const MAX_PAX_TIERS = 6;
/** Ghế dành cho hướng dẫn viên khi xét sức chứa xe. */
export const GUIDE_SEATS = 1;
/** Các loại ghế chuẩn (service-pricing.md). */
const STANDARD_SEATS = [4, 7, 16, 29, 45];

export function tiersOf(quote: Pick<Quotation, 'paxTiers'>): PaxTier[] {
  return quote.paxTiers?.length ? quote.paxTiers : DEFAULT_PAX_TIERS;
}

export function focPolicyOf(quote: Pick<Quotation, 'focPerPaying'>): number {
  return quote.focPerPaying && quote.focPerPaying > 0 ? quote.focPerPaying : DEFAULT_FOC_PER_PAYING;
}

export function focForPaying(paying: number, perPaying: number): number {
  return perPaying > 0 ? Math.floor(paying / perPaying) : 0;
}

/** Lỗi của danh sách bậc (null = hợp lệ). */
export function validateTiers(tiers: PaxTier[]): string | null {
  if (tiers.length === 0) return 'Cần ít nhất 1 bậc';
  if (tiers.length > MAX_PAX_TIERS) return `Tối đa ${MAX_PAX_TIERS} bậc`;
  for (const [k, t] of tiers.entries()) {
    if (!Number.isInteger(t.min) || !Number.isInteger(t.max) || t.min < 1) {
      return `Bậc ${k + 1}: số khách là số nguyên ≥ 1`;
    }
    if (t.max < t.min) return `Bậc ${k + 1}: "đến" phải ≥ "từ"`;
    const prev = tiers[k - 1];
    if (prev && t.min <= prev.max) return `Bậc ${k + 1} chồng lên bậc ${k} — xếp tăng dần, không chồng`;
  }
  return null;
}

export type TierNoteCode = 'vehicle_resized' | 'vehicle_over_capacity' | 'vehicle_no_smaller';

export interface TierNote {
  code: TierNoteCode;
  itemId: Id;
  dayNo: number;
  tone: 'info' | 'warning';
  message: string;
}

/** Lựa chọn xe cùng tuyến (cùng NCC) theo dòng: itemId → các ô Kho giá kèm số chỗ. */
export type VehicleChoices = Record<Id, RateChoice[]>;

function resizeVehicle(
  item: QuotationItem,
  need: number,
  choices: RateChoice[],
  at: ISODateTime,
): { item: QuotationItem; note?: Omit<TierNote, 'itemId' | 'dayNo'> } {
  const current =
    choices.find((c) => c.cellId === item.sourceCellId) ??
    choices.find((c) => c.serviceItemId === item.serviceItemId);
  const seats = current?.seats;
  if (!seats) return { item };
  const fits = choices
    .filter((c) => c.validity === 'valid' && (c.seats ?? 0) >= need)
    .sort((a, b) => (a.seats ?? 0) - (b.seats ?? 0));
  const best = fits[0];
  if (!best) {
    if (seats >= need) return { item };
    return {
      item,
      note: {
        code: 'vehicle_over_capacity',
        tone: 'warning',
        message: `cần xe ≥ ${need} chỗ, Kho giá chưa có giá tuyến này — giữ xe ${seats} chỗ`,
      },
    };
  }
  if (best.seats === seats) {
    const smallest = STANDARD_SEATS.find((s) => s >= need);
    if (smallest && smallest < seats) {
      return {
        item,
        note: {
          code: 'vehicle_no_smaller',
          tone: 'info',
          message: `chưa có giá xe ${smallest} chỗ cùng tuyến — giữ xe ${seats} chỗ`,
        },
      };
    }
    return { item };
  }
  return {
    item: replaceWithChoice(item, best, at),
    note: { code: 'vehicle_resized', tone: 'info', message: `xe ${seats} → ${best.seats} chỗ` },
  };
}

/** Báo giá của một bậc: pax = số khách trả tiền của bậc, FOC đoàn theo chính sách, dòng tính lại. */
export function tierQuote(
  quote: Quotation,
  paying: number,
  vehicles: VehicleChoices,
  at: ISODateTime,
): { quote: Quotation; notes: TierNote[] } {
  const foc = focForPaying(paying, focPolicyOf(quote));
  const persons = paying + foc;
  const before = quote.pax + quote.groupFoc;
  const notes: TierNote[] = [];
  const items = quote.items.map((item): QuotationItem => {
    switch (item.serviceType) {
      case 'hotel': {
        const rooms = Math.ceil(persons / 2);
        return { ...item, rooms, quantity: rooms * Math.max(1, item.nights ?? 1), focQty: null };
      }
      case 'vehicle': {
        const r = resizeVehicle(item, persons + GUIDE_SEATS, vehicles[item.id] ?? [], at);
        if (r.note) notes.push({ ...r.note, itemId: item.id, dayNo: item.dayNo });
        return r.item;
      }
      default: {
        const quantity =
          item.quantity === before
            ? persons
            : item.quantity === quote.pax
              ? paying
              : Math.max(1, Math.round((item.quantity * persons) / Math.max(1, before)));
        return { ...item, quantity, focQty: null };
      }
    }
  });
  return { quote: { ...quote, pax: paying, groupFoc: foc, items }, notes };
}

export interface TierCell {
  code: OptionCode;
  pricePerPaxUsd: number;
  marginPct: number;
  belowFloor: boolean;
}

export interface TierRow {
  tier: PaxTier;
  paying: number;
  foc: number;
  cells: TierCell[];
  notes: TierNote[];
}

/** Bảng bậc × phương án → giá bán/pax (markup hiện tại) và lãi gộp %, cờ dưới sàn từng ô. */
export function computeTierTable(
  quote: Quotation,
  ctx: PricingContext,
  vehicles: VehicleChoices,
  at: ISODateTime,
): TierRow[] {
  const floor = ctx.marginFloorPct;
  return tiersOf(quote).map((tier) => {
    const { quote: tq, notes } = tierQuote(quote, tier.min, vehicles, at);
    const calc = computeQuotation(tq, ctx);
    return {
      tier,
      paying: tq.pax,
      foc: tq.groupFoc,
      notes,
      cells: calc.options.map((o) => ({
        code: o.code,
        pricePerPaxUsd: o.pricePerPaxUsd,
        marginPct: o.marginPct,
        belowFloor: floor !== null && o.totalRevenueUsd > 0 && o.marginPct < floor,
      })),
    };
  });
}

/** "10–14" */
export function tierLabel(tier: PaxTier): string {
  return tier.min === tier.max ? `${tier.min}` : `${tier.min}–${tier.max}`;
}
