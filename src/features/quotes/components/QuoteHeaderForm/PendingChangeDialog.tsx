import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatDate } from '@/lib/format';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { HeaderFormApi } from './use-header-form';

interface PendingChangeDialogProps {
  h: HeaderFormApi;
  segments: MarketSegment[];
  itemCount: number;
}

/** Đổi phân khúc / ngày đi khi đã có dòng → hỏi xác nhận; dòng giữ snapshot và bị gắn cờ (không âm thầm tính lại giá vốn). */
export function PendingChangeDialog({ h, segments, itemCount }: PendingChangeDialogProps) {
  const isSegment = h.pending?.field === 'segmentId';
  return (
    <ConfirmDialog
      open={!!h.pending}
      onOpenChange={(open) => !open && h.cancelPending()}
      title={
        isSegment
          ? `Đổi phân khúc sang ${segments.find((s) => s.id === h.pending?.value)?.name ?? ''}?`
          : `Đổi ngày khởi hành sang ${formatDate(h.pending?.value)}?`
      }
      description={
        isSegment
          ? `Báo giá đã có ${itemCount} dòng. Dòng giữ giá vốn đã chụp và bị gắn cờ “Không khớp phân khúc”; markup mặc định đổi theo phân khúc mới.`
          : `Báo giá đã có ${itemCount} dòng. Dòng giữ giá vốn đã chụp; giá hết hiệu lực trước ngày dùng mới sẽ bị gắn cờ.`
      }
      confirmLabel={isSegment ? 'Đổi phân khúc' : 'Đổi ngày khởi hành'}
      cancelLabel="Giữ như cũ"
      onConfirm={h.confirmPending}
    />
  );
}
