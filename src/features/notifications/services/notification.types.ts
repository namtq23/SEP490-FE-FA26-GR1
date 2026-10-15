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
  | 'contract_expiring';

export interface Notification {
  id: Id;
  recipientId: Id;
  kind: NotificationKind;
  /** "Lan gửi duyệt bảng giá Furama — Thu–Đông 2026". */
  title: string;
  actorId?: Id;
  at: ISODateTime;
  read: boolean;
  /** Đường dẫn tới đúng màn xử lý. */
  link: string;
}
