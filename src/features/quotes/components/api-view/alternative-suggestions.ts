import type { RateEntry } from '@/features/rates/services/rate.types';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';

export interface AlternativeSuggestion {
  name: string;
  supplierId: string;
  /** Giá NET/đv thấp nhất của NCC, quy về tiền báo giá. */
  cost: number;
  /** Chênh so với giá vốn gốc của dòng chính (dương = đắt hơn). */
  delta: number;
  /** Trong khoảng ±tolerance của giá dòng chính. */
  near: boolean;
}

/** Tên hiển thị: khách sạn lấy tên KS (trước " – hạng phòng"), dịch vụ khác lấy tên dịch vụ. */
export const rateName = (e: Pick<RateEntry, 'serviceType' | 'serviceName' | 'supplierName'>) =>
  (e.serviceType === 'hotel' ? e.serviceName.split(' – ')[0] : e.serviceName) || e.supplierName;

/** NET quy về tiền báo giá (như ngăn Kho giá); không quy đổi được → NaN. */
export function toQuoteCurrency(
  detail: Pick<BackendQuotationDetail, 'currencyCode' | 'exchangeRateBaseCurrency' | 'exchangeRate'>,
  amount: number,
  currency: string,
) {
  if (currency === detail.currencyCode) return amount;
  if (currency === detail.exchangeRateBaseCurrency) return amount / detail.exchangeRate;
  return NaN;
}

/**
 * #175 — Gợi ý lựa chọn tương đương cho một dòng: các NCC KHÁC trong cùng kết quả Kho giá (đã lọc theo khu vực
 * của ngày, ngày dùng, phân khúc), cùng loại dịch vụ, khách sạn thì cùng hạng sao với dòng chính; sắp theo độ
 * chênh giá. Không gợi ý chéo khu vực (HN ≠ Đà Nẵng) vì truy vấn đã lọc theo khu vực.
 */
export function suggestAlternatives(
  rates: RateEntry[],
  main: { supplierId?: string | null; serviceType: RateEntry['serviceType']; cost: number },
  detail: Pick<BackendQuotationDetail, 'currencyCode' | 'exchangeRateBaseCurrency' | 'exchangeRate'>,
  exclude: string[],
  tolerance = 0.1,
): AlternativeSuggestion[] {
  const sameType = rates.filter((r) => r.serviceType === main.serviceType);
  const tier =
    main.serviceType === 'hotel'
      ? sameType.find((r) => r.supplierId === main.supplierId && r.starTierId)?.starTierId
      : undefined;
  const taken = new Set(exclude.map((n) => n.trim().toLowerCase()));
  const best = new Map<string, AlternativeSuggestion>();
  for (const r of sameType) {
    if (r.supplierId === main.supplierId || (tier && r.starTierId !== tier)) continue;
    const name = rateName(r);
    if (taken.has(name.toLowerCase())) continue;
    const cost = toQuoteCurrency(detail, r.net, r.currency);
    if (!Number.isFinite(cost)) continue;
    const prev = best.get(r.supplierId);
    if (prev && prev.cost <= cost) continue;
    const delta = Math.round((cost - main.cost) * 100) / 100;
    best.set(r.supplierId, {
      name,
      supplierId: r.supplierId,
      cost,
      delta,
      near: main.cost > 0 && Math.abs(delta) <= main.cost * tolerance,
    });
  }
  return [...best.values()].sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta));
}
