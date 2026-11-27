import type { QuotationApprovalStatus } from '../services/quotation.types';

export type ApprovalBadgeVariant = 'gold' | 'success' | 'danger';

/** Nhãn + màu badge trạng thái duyệt — dùng chung cho danh sách, đầu trang báo giá và chuông thông báo. */
export const APPROVAL_BADGE: Partial<
  Record<QuotationApprovalStatus, { label: string; variant: ApprovalBadgeVariant }>
> = {
  PENDING: { label: 'Chờ duyệt', variant: 'gold' },
  APPROVED: { label: 'Đã duyệt', variant: 'success' },
  REJECTED: { label: 'Bị trả về', variant: 'danger' },
};

/** Loại thông báo duyệt báo giá → badge trong chuông. */
export const APPROVAL_NOTIFICATION_BADGE: Record<string, { label: string; variant: ApprovalBadgeVariant }> = {
  quotation_approval_requested: APPROVAL_BADGE.PENDING!,
  quotation_approved: APPROVAL_BADGE.APPROVED!,
  quotation_rejected: APPROVAL_BADGE.REJECTED!,
};

/**
 * Báo giá của Sale cần Sale xử lý: đã duyệt (gửi khách được) hoặc bị trả về (sửa rồi gửi duyệt lại).
 * Chỉ tính bản chưa gửi.
 */
export function needsSellerAction(q: { sentAt: string | null; approvalStatus?: QuotationApprovalStatus }) {
  return !q.sentAt && (q.approvalStatus === 'APPROVED' || q.approvalStatus === 'REJECTED');
}
