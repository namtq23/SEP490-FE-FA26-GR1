import type { ContractStatus } from '@/features/suppliers/services/contract.types';
import type { ServiceType } from '@/types/common';
import type { PriceSheet, PriceSheetStatus } from '../services/price-sheet.types';
import type { SheetProgress } from './sheet-progress';

/** Ô khoá khi bảng Chờ duyệt / Đã duyệt / Hết hiệu lực (sửa bảng Đã duyệt = tạo phiên bản mới). */
export function isSheetLocked(status: PriceSheetStatus): boolean {
  return status === 'pending' || status === 'approved' || status === 'expired';
}

export function isSheetEditable(status: PriceSheetStatus): boolean {
  return status === 'draft' || status === 'returned';
}

/**
 * Bảng giá nhà hàng duyệt luôn khi gửi: giá/pax là thỏa thuận trực tiếp với nhà hàng nên không qua
 * hàng đợi duyệt (xem autoApprovesOnSubmit phía BE). Nút vì thế đọc là "Gửi & duyệt".
 */
export const autoApprovesOnSubmit = (type: ServiceType) => type === 'restaurant';

export const submitLabel = (type: ServiceType, resubmit: boolean) =>
  autoApprovesOnSubmit(type) ? 'Gửi & duyệt' : resubmit ? 'Gửi duyệt lại' : 'Gửi duyệt';

export type SubmitCheck = { ok: true } | { ok: false; reason: string };

/** "Gửi duyệt" chỉ sáng khi đủ ô và HĐ cho phép (EXPERIENCE › SheetProgress, State Patterns). */
export function canSubmitSheet(
  sheet: Pick<PriceSheet, 'status'>,
  progress: SheetProgress,
  contractStatus: ContractStatus,
  contractCode: string,
): SubmitCheck {
  if (!isSheetEditable(sheet.status)) return { ok: false, reason: 'Bảng giá đang khoá' };
  if (contractStatus === 'negotiating') {
    return { ok: false, reason: `HĐ ${contractCode} đang đàm phán — chưa gửi duyệt được` };
  }
  if (contractStatus === 'expired')
    return { ok: false, reason: `HĐ ${contractCode} đã hết hạn — chưa gửi duyệt được` };
  const left = progress.total - progress.filled;
  if (progress.total === 0) return { ok: false, reason: 'Chưa có mục dịch vụ nào' };
  if (left > 0) return { ok: false, reason: `Còn ${left} ô chưa có giá` };
  return { ok: true };
}
