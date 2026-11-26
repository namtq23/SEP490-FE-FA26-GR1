import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface DeleteRuleDialogProps {
  /** Quy tắc đang chờ xác nhận xoá; null = đóng. */
  rule: { name: string; code: string } | null;
  noun: 'quy tắc' | 'ngoại lệ';
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Xác nhận xoá quy tắc / ngoại lệ NCC. BE chỉ cho xoá khi chưa áp vào báo giá nào (409 nếu đã dùng) —
 * quy tắc đã dùng phải giữ để báo giá cũ còn truy được nguồn điều chỉnh, nên gợi ý Tạm tắt.
 */
export function DeleteRuleDialog({ rule, noun, pending, onCancel, onConfirm }: DeleteRuleDialogProps) {
  return (
    <ConfirmDialog
      open={!!rule}
      onOpenChange={(open) => !open && onCancel()}
      title={`Xoá ${noun} "${rule?.name ?? ''}"?`}
      description={
        <>
          <span className="font-mono">{rule?.code}</span> sẽ bị xoá hẳn, không khôi phục được. Chỉ xoá được
          khi chưa áp vào báo giá nào — nếu đã dùng, hãy tắt công tắc (Tạm tắt) thay vì xoá.
        </>
      }
      confirmLabel={`Xoá ${noun}`}
      destructive
      pending={pending}
      onConfirm={onConfirm}
    />
  );
}
