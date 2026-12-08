import type { Id, ISODateTime } from '@/types/common';

/** Sự kiện chuông thông báo (EXPERIENCE › NotificationBell). Không toast đẩy. */
export type NotificationKind =
  | 'sheet_submitted'
  | 'sheet_approved'
  | 'sheet_returned'
  | 'shared_rule_pending'
  | 'shared_rule_approved'
  | 'shared_rule_rejected'
  | 'survey_submitted'
  | 'survey_reviewed'
  | 'contract_expiring'
  // UC-Q07 — thông báo cho saler, BE quét on-demand khi gọi GET /notifications.
  | 'quotation_expiring'
  | 'quotation_rule_drift'
  | 'quotation_supplier_price_expiring'
  | 'quotation_confirmed'
  | 'quotation_cancelled'
  // Duyệt báo giá: Trưởng BP Thị trường nhận khi Sale gửi duyệt; Sale nhận khi được duyệt / bị trả về.
  | 'quotation_approval_requested'
  | 'quotation_approved'
  | 'quotation_rejected'
  // UC-D08 — nhắc việc sau chốt báo giá (Sale: thiếu feedback; nhân viên visa: đoàn sắp đi chưa xong visa).
  | 'feedback_missing'
  | 'group_visa_pending'
  // Sale phụ trách mã khách (BE 0055): được giao / bị chuyển sang sale khác.
  | 'partner_owner_assigned'
  | 'partner_owner_revoked';

export interface Notification {
  id: Id;
  /** Chỉ có ở dữ liệu mock; BE trả thông báo của người gọi, không kèm recipientId. */
  recipientId?: Id;
  kind: NotificationKind;
  /** "Lan gửi duyệt bảng giá Furama — Thu–Đông 2026". */
  title: string;
  actorId?: Id;
  at: ISODateTime;
  read: boolean;
  /** Đường dẫn tới đúng màn xử lý. */
  link: string | null;
}
