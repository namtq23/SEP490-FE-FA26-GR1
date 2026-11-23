import { httpClient } from '@/lib/http-client';
import type { Id, ISODate } from '@/types/common';

/** Ngữ cảnh đoàn để tính giá thực: ngày đi, số đêm, số khách trả tiền, phân khúc. */
export interface EffectiveContext {
  startDate: ISODate;
  nights: number;
  payingGuestCount: number;
  segmentId?: Id;
}

export interface EffectiveAdjustment {
  ruleId: number;
  ruleCode: string;
  ruleName: string;
  kind: 'SURCHARGE' | 'DISCOUNT' | 'FOC';
  valueMode: 'PERCENT' | 'AMOUNT' | null;
  valueAmount: number | null;
  /** Chênh lệch trên một đơn vị giá (tiền của ô giá). */
  unitDelta: number | null;
  /** Số đêm/lần dùng trúng quy tắc. */
  hitOccurrences: number;
  serviceDates: string[];
}

/** Giá thực = giá vốn sau quy tắc của một ô Kho giá (BE chạy engine giá của báo giá). */
export interface EffectiveRate {
  cellId: Id;
  currency: string;
  net: number;
  effective: number;
  adjustmentTotal: number;
  adjustments: EffectiveAdjustment[];
  warnings: string[];
}

interface EffectiveResponse {
  items: {
    priceId: number;
    currencyCode: string;
    netPrice: number | null;
    effectiveUnitPrice: number;
    adjustmentTotal: number;
    adjustments: EffectiveAdjustment[];
    warnings: string[];
  }[];
}

/** BE nhận tối đa 100 ô giá mỗi lần. */
const LIMIT = 100;

/** Số nguyên dương hợp lệ để gửi API (id phân khúc "all"/rỗng bị bỏ). */
const positiveId = (id: Id | undefined) => (id && /^[1-9]\d*$/.test(id) ? Number(id) : undefined);

export async function getEffectiveRates(
  cellIds: Id[],
  ctx: EffectiveContext,
): Promise<Map<Id, EffectiveRate>> {
  const ids = [...new Set(cellIds.map(positiveId).filter((n): n is number => n !== undefined))];
  const out = new Map<Id, EffectiveRate>();
  for (let i = 0; i < ids.length; i += LIMIT) {
    const res = await httpClient.post<EffectiveResponse>('/prices/repository/effective', {
      priceIds: ids.slice(i, i + LIMIT),
      startDate: ctx.startDate,
      nights: ctx.nights,
      payingGuestCount: ctx.payingGuestCount,
      marketSegmentId: positiveId(ctx.segmentId),
    });
    if (!Array.isArray(res?.items)) throw new Error('Dữ liệu giá thực không đúng định dạng');
    for (const r of res.items)
      if (r.netPrice !== null)
        out.set(String(r.priceId), {
          cellId: String(r.priceId),
          currency: r.currencyCode,
          net: r.netPrice,
          effective: r.effectiveUnitPrice,
          adjustmentTotal: r.adjustmentTotal,
          adjustments: r.adjustments,
          warnings: r.warnings,
        });
  }
  return out;
}
