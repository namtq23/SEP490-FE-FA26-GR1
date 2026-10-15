import type { FocPolicy, ServiceType } from '@/types/common';

/**
 * FOC NCC: "15+1" = cứ 15 đơn vị trả tiền tặng 1 (một nhóm 16 đơn vị có 1 miễn phí).
 * 20 phòng với 15+1 → 1 phòng miễn phí; 11 phòng → 0.
 */
export function computeFocQty(quantity: number, policy: FocPolicy | null | undefined): number {
  if (!policy || policy.paid <= 0 || policy.free <= 0 || quantity <= 0) return 0;
  return Math.floor(quantity / (policy.paid + policy.free)) * policy.free;
}

/** Đọc "15+1" hoặc "1/15" (nhà hàng). Trả null nếu không hợp lệ. */
export function parseFocPolicy(text: string): FocPolicy | null {
  const plus = /^\s*(\d+)\s*\+\s*(\d+)\s*$/.exec(text);
  if (plus) return toPolicy(Number(plus[1]), Number(plus[2]));
  const slash = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(text);
  if (slash) return toPolicy(Number(slash[2]), Number(slash[1]));
  return null;
}

function toPolicy(paid: number, free: number): FocPolicy | null {
  return paid > 0 && free > 0 ? { paid, free } : null;
}

/** Hiển thị: khách sạn/vé "15+1", nhà hàng "1/15" (EXPERIENCE › biến thể ma trận). */
export function formatFocPolicy(policy: FocPolicy | null | undefined, type?: ServiceType): string {
  if (!policy) return '';
  return type === 'restaurant' ? `${policy.free}/${policy.paid}` : `${policy.paid}+${policy.free}`;
}
