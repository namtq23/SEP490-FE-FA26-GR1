import type { QuotationStatus } from '../services/quotation.types';

/** Thứ tự cột của "Bảng tiến trình" (QuoteBoard) — khớp STATUS_TABS bỏ "all". */
export const BOARD_COLUMNS: QuotationStatus[] = [
  'draft',
  'sent',
  'under_review',
  'confirmed',
  'cancelled',
];

/** Loại chuyển trạng thái khi kéo thẻ sang cột khác (reopen không nằm đây — không đổi trạng thái tại chỗ). */
export type DragTransitionKind = 'send' | 'review' | 'confirm' | 'cancel';

const TRANSITIONS: Record<QuotationStatus, Partial<Record<QuotationStatus, DragTransitionKind>>> = {
  draft: { sent: 'send' },
  sent: { under_review: 'review', confirmed: 'confirm', cancelled: 'cancel' },
  under_review: { confirmed: 'confirm', cancelled: 'cancel' },
  confirmed: {},
  cancelled: {},
};

/**
 * Chuyển trạng thái hợp lệ khi kéo thẻ từ `from` sang cột `to` — đúng những nút mà `QuoteActions`
 * hiện theo trạng thái (Nháp→Đã gửi; Đã gửi/Đang xem xét→Đã xác nhận/Huỷ; Đã gửi→Đang xem xét).
 * `null` = không hợp lệ (vd Nháp→Đã xác nhận) → thẻ không di chuyển, báo lỗi.
 */
export function getDragTransition(
  from: QuotationStatus,
  to: QuotationStatus,
): DragTransitionKind | null {
  if (from === to) return null;
  return TRANSITIONS[from][to] ?? null;
}

/** `send` không cần lý do (ConfirmDialog đơn giản); các chuyển còn lại dùng ReasonDialog. */
export function needsReasonDialog(kind: DragTransitionKind): boolean {
  return kind !== 'send';
}
