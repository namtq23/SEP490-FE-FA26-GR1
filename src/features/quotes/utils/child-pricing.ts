/**
 * Chính sách giá trẻ em của BBK: tính theo giá mỗi khách của đoàn và việc trẻ có ngủ giường riêng hay không.
 * Báo giá chỉ tính số khách (người lớn + trẻ chiếm giường riêng); trẻ ngủ chung giường KHÔNG vào số khách,
 * nên không làm thay đổi giá vốn/giá bán của đoàn — giá của trẻ suy ra từ giá/khách bên dưới.
 */
export type ChildBand = 'UNDER_3' | 'AGE_3_6' | 'AGE_6_12' | 'OWN_BED';

export interface ChildRate {
  band: ChildBand;
  /** Tỷ lệ trên giá mỗi khách của đoàn: 0 = miễn phí, 1 = như người lớn. */
  rate: number;
}

export const CHILD_RATES: readonly ChildRate[] = [
  { band: 'UNDER_3', rate: 0 },
  { band: 'AGE_3_6', rate: 0.5 },
  { band: 'AGE_6_12', rate: 0.65 },
  { band: 'OWN_BED', rate: 1 },
];

/** Giá một trẻ theo giá/khách của đoàn (làm tròn 2 số lẻ như giá/khách). */
export function childPrice(pricePerPerson: number, rate: number): number {
  if (!Number.isFinite(pricePerPerson) || pricePerPerson <= 0) return 0;
  return Math.round(pricePerPerson * rate * 100) / 100;
}

/** Bảng giá trẻ em cho một mức giá/khách. */
export function childPrices(pricePerPerson: number): (ChildRate & { price: number })[] {
  return CHILD_RATES.map((r) => ({ ...r, price: childPrice(pricePerPerson, r.rate) }));
}

/** Số khách tính báo giá từ yêu cầu: chỉ người lớn — trẻ chiếm giường riêng Sale cộng thêm khi đã rõ. */
export function payingGuestsFromRequest(adultCount: number | null | undefined): number {
  return Math.max(0, adultCount ?? 0);
}
