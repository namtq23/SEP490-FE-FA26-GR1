import { diffDays } from '@/lib/dates';
import type { ISODate } from '@/types/common';
import type { ContractStatus, PriceContract } from '../services/contract.types';
import type { ContractView } from '../services/supplier-view.types';

/** HĐ còn ≤ 30 ngày hiệu lực được gắn cờ "Sắp hết hạn" (CAP-5). */
export const CONTRACT_EXPIRING_DAYS = 30;

/** Đang đàm phán → Hiệu lực → Sắp hết hạn (≤30 ngày) → Hết hạn; tính từ ngày `today`. */
export function contractStatus(
  contract: Pick<PriceContract, 'negotiating' | 'validTo'>,
  today: ISODate,
): ContractStatus {
  if (contract.negotiating) return 'negotiating';
  if (today > contract.validTo) return 'expired';
  if (diffDays(today, contract.validTo) <= CONTRACT_EXPIRING_DAYS) return 'expiring';
  return 'active';
}

/** Số ngày còn lại tới hết hạn (âm nếu đã hết). */
export function contractDaysLeft(contract: Pick<PriceContract, 'validTo'>, today: ISODate): number {
  return diffDays(today, contract.validTo);
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  negotiating: 'Đang đàm phán',
  active: 'Hiệu lực',
  expiring: 'Sắp hết hạn',
  expired: 'Hết hạn',
};

/** HĐ dùng được để lưu nháp bảng giá (Hết hạn hiện vô hiệu ở bước chọn HĐ). */
export function contractSelectable(status: ContractStatus): boolean {
  return status !== 'expired';
}

/** Đuôi badge "Sắp hết hạn · còn 24 ngày". */
export function contractBadgeSuffix(contract: Pick<ContractView, 'status' | 'daysLeft'>): string | undefined {
  return contract.status === 'expiring' ? `· còn ${contract.daysLeft} ngày` : undefined;
}

const CURRENT_RANK: Record<ContractStatus, number> = { expiring: 4, active: 4, negotiating: 2, expired: 1 };

/** HĐ hiện hành tiêu biểu: Hiệu lực/Sắp hết hạn > Đang đàm phán > Hết hạn; cùng hạng lấy HĐ hết hạn muộn nhất. */
export function pickCurrentContract<T extends Pick<ContractView, 'status' | 'validTo'>>(
  contracts: T[],
): T | null {
  return (
    [...contracts].sort(
      (a, b) => CURRENT_RANK[b.status] - CURRENT_RANK[a.status] || b.validTo.localeCompare(a.validTo),
    )[0] ?? null
  );
}
