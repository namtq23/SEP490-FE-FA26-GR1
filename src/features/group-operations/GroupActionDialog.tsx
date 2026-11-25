import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { statusMeta } from '@/components/common/StatusBadge';
import { ReasonDialog } from '@/features/quotes/components/dialogs/ReasonDialog';
import { CompleteGroupDialog } from './CompleteGroupDialog';
import type { GroupAction, GroupStatus } from './group-status';

interface GroupActionDialogProps {
  group: { name: string; endDate: string; hasFeedback?: boolean };
  /** Thao tác đang xác nhận; null = đóng. */
  action: GroupAction | null;
  pending: boolean;
  onClose: () => void;
  /** Ném lỗi khi không lưu được để giữ hộp thoại mở (lỗi đã hiện trên trang). */
  run: (to: GroupStatus, reason?: string) => Promise<void>;
  /** Mở khu Feedback (từ hộp thoại Hoàn tất); không truyền thì ẩn link. */
  onOpenFeedback?: () => void;
}

/**
 * Hộp thoại xác nhận đổi trạng thái đoàn, dùng chung cho nút ở chi tiết đoàn và kéo thả trên Kanban:
 * Hoàn tất → kiểm tra feedback (lý do khi chưa có); Huỷ / Mở lại → lý do bắt buộc; bước thường → xác nhận.
 */
export function GroupActionDialog({
  group,
  action,
  pending,
  onClose,
  run,
  onOpenFeedback,
}: GroupActionDialogProps) {
  if (!action) return null;
  const close = (open: boolean) => !open && onClose();
  const title = `${action.label}: ${group.name}?`;

  if (action.to === 'DONE')
    return (
      <CompleteGroupDialog
        open
        onOpenChange={close}
        groupName={group.name}
        endDate={group.endDate}
        hasFeedback={!!group.hasFeedback}
        pending={pending}
        onConfirm={(reason) => run('DONE', reason)}
        onOpenFeedback={onOpenFeedback}
      />
    );

  if (action.reason === 'required')
    return (
      <ReasonDialog
        open
        onOpenChange={close}
        title={title}
        description={
          action.to === 'CANCELLED'
            ? 'Đoàn chuyển sang Huỷ và chỉ còn xem. Báo giá vẫn giữ “Đã xác nhận” làm hồ sơ.'
            : 'Đoàn quay về “Chờ feedback” để nhập thêm phản hồi.'
        }
        label={action.to === 'CANCELLED' ? 'Lý do huỷ đoàn' : 'Lý do mở lại'}
        placeholder={
          action.to === 'CANCELLED' ? 'Vd: Đối tác huỷ đoàn vì lịch bay' : 'Vd: Khách gửi feedback muộn'
        }
        confirmLabel={action.label}
        destructive={action.destructive}
        onConfirm={(reason) => run(action.to, reason)}
      />
    );

  return (
    <ConfirmDialog
      open
      onOpenChange={close}
      title={title}
      description={`Đoàn chuyển sang “${statusMeta('groupStatus', action.to).label}”.`}
      confirmLabel={action.label}
      pending={pending}
      onConfirm={async () => {
        try {
          await run(action.to);
          onClose();
        } catch {
          // Lỗi đã hiện trên trang; giữ hộp thoại để thử lại.
        }
      }}
    />
  );
}
