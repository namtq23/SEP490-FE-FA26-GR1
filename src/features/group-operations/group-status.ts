/**
 * Vòng đời đoàn (khớp BE set_travel_group_status, migration 0037):
 * Chuẩn bị → Đang chạy → Chờ feedback → Hoàn tất, Huỷ từ mọi bước chưa xong, Hoàn tất mở lại về Chờ feedback.
 * Hệ thống tự chuyển theo ngày khởi hành / kết thúc; Seller phụ trách vẫn chuyển tay được.
 */
export type GroupStatus = 'PREPARING' | 'RUNNING' | 'AWAITING_FEEDBACK' | 'DONE' | 'CANCELLED';

/** Bước chính hiển thị trên thanh tiến trình (Huỷ là nhánh rẽ, không nằm trên thanh). */
export const GROUP_FLOW: GroupStatus[] = ['PREPARING', 'RUNNING', 'AWAITING_FEEDBACK', 'DONE'];
/** Cột của bảng Kanban đoàn. */
export const GROUP_BOARD_COLUMNS: GroupStatus[] = [...GROUP_FLOW, 'CANCELLED'];

export type ReasonRule = 'none' | 'optional' | 'required';
export interface GroupAction {
  to: GroupStatus;
  label: string;
  reason: ReasonRule;
  destructive?: boolean;
  /** Nút phụ (viền), không phải bước kế tiếp. */
  secondary?: boolean;
}

const CANCEL: GroupAction = {
  to: 'CANCELLED',
  label: 'Huỷ đoàn',
  reason: 'required',
  destructive: true,
  secondary: true,
};

/** Thao tác Seller được làm ở mỗi trạng thái. Hoàn tất chỉ bắt buộc lý do khi đoàn chưa có feedback. */
export function groupActions(status: GroupStatus, hasFeedback: boolean): GroupAction[] {
  switch (status) {
    case 'PREPARING':
      return [{ to: 'RUNNING', label: 'Bắt đầu chạy tour', reason: 'none' }, CANCEL];
    case 'RUNNING':
      return [{ to: 'AWAITING_FEEDBACK', label: 'Kết thúc tour · chờ feedback', reason: 'none' }, CANCEL];
    case 'AWAITING_FEEDBACK':
      return [{ to: 'DONE', label: 'Hoàn tất đoàn', reason: hasFeedback ? 'optional' : 'required' }, CANCEL];
    case 'DONE':
      return [{ to: 'AWAITING_FEEDBACK', label: 'Mở lại chờ feedback', reason: 'required', secondary: true }];
    default:
      return [];
  }
}

/** Đoàn đã đóng (Hoàn tất / Huỷ) chỉ còn xem: không mở phiếu visa mới. */
export const isGroupClosed = (status: GroupStatus | undefined) => status === 'DONE' || status === 'CANCELLED';

/** Feedback nhập được khi đoàn Chờ feedback; xem lại được khi đã Hoàn tất. */
export const showsFeedback = (status: GroupStatus | undefined) =>
  status === 'AWAITING_FEEDBACK' || status === 'DONE';
