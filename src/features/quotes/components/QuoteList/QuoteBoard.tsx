import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { statusMeta } from '@/components/common/StatusBadge/status-map';
import {
  useCancelQuotation,
  useConfirmQuotation,
  useMarkQuotationSent,
  useMarkQuotationUnderReview,
} from '../../hooks/use-quotes';
import type { QuotationRow } from '../../services/quotation.service';
import type { Quotation, QuotationStatus } from '../../services/quotation.types';
import {
  BOARD_COLUMNS,
  getDragTransition,
  needsReasonDialog,
  type DragTransitionKind,
} from '../../utils/board-transitions';
import { ReasonDialog } from '../dialogs/ReasonDialog';
import { QuoteBoardCard } from './QuoteBoardCard';
import { QuoteBoardColumn } from './QuoteBoardColumn';

interface QuoteBoardProps {
  rows: QuotationRow[];
  floorPct: number | null;
  showOwner: boolean;
  /** Cột "Nháp" chỉ cho người có quyền lập báo giá (Tổng quản / người chỉ xem không có nháp để xử lý). */
  showDrafts: boolean;
}

interface PendingTransition {
  quote: Quotation;
  kind: DragTransitionKind;
}

const REASON_COPY: Record<
  Exclude<DragTransitionKind, 'send'>,
  {
    title: (q: Quotation) => string;
    description: (q: Quotation) => string;
    label: string;
    placeholder: string;
    confirmLabel: string;
    destructive?: boolean;
  }
> = {
  review: {
    title: (q) => `Đánh dấu ${q.code} đang được xem xét?`,
    description: (q) =>
      `${q.partnerName} đã nhận báo giá nhưng chưa chốt. Ghi lý do để cả nhóm biết đang chờ gì.`,
    label: 'Lý do đang xem xét',
    placeholder: 'Vd: Đối tác so sánh với 2 nhà cung cấp khác, hạn trả lời 25/11',
    confirmLabel: 'Đánh dấu đang xem xét',
  },
  confirm: {
    title: (q) => `Xác nhận ${q.code}?`,
    description: (q) =>
      `${q.partnerName} đã đồng ý. Báo giá chuyển sang Đã xác nhận, chỉ đọc; chỉ còn Nhân bản và Xem bản in.`,
    label: 'Căn cứ xác nhận',
    placeholder: 'Vd: Đối tác đồng ý phương án A qua email ngày 20/11',
    confirmLabel: 'Xác nhận',
  },
  cancel: {
    title: (q) => `Huỷ báo giá ${q.code}?`,
    description: () => 'Báo giá chuyển sang Huỷ, chỉ đọc. Vẫn nhân bản được cho đoàn khác.',
    label: 'Lý do huỷ',
    placeholder: 'Vd: Đối tác chọn công ty khác',
    confirmLabel: 'Huỷ báo giá',
    destructive: true,
  },
};

/** "Bảng tiến trình": 5 cột theo trạng thái thật, kéo thẻ sang cột khác gọi đúng API đổi trạng thái. */
export function QuoteBoard({ rows, floorPct, showOwner, showDrafts }: QuoteBoardProps) {
  const [pending, setPending] = useState<PendingTransition | null>(null);
  const [activeRow, setActiveRow] = useState<QuotationRow | null>(null);
  const send = useMarkQuotationSent();
  const review = useMarkQuotationUnderReview();
  const confirm = useConfirmQuotation();
  const cancel = useCancelQuotation();

  const byStatus = useMemo(() => {
    const groups = new Map<QuotationStatus, QuotationRow[]>(BOARD_COLUMNS.map((s) => [s, []]));
    for (const row of rows) groups.get(row.quote.status)?.push(row);
    return groups;
  }, [rows]);
  const columns = showDrafts ? BOARD_COLUMNS : BOARD_COLUMNS.filter((s) => s !== 'draft');
  const rowById = useMemo(() => new Map(rows.map((r) => [String(r.quote.id), r])), [rows]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const close = () => setPending(null);

  function onDragStart(event: DragStartEvent) {
    setActiveRow(rowById.get(String(event.active.id)) ?? null);
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveRow(null);
    const { active, over } = event;
    if (!over) return;
    const row = rowById.get(String(active.id));
    if (!row) return;
    const from = row.quote.status;
    const to = over.id as QuotationStatus;
    if (from === to) return;
    const kind = getDragTransition(from, to);
    if (!kind) {
      toast.error(
        `Không thể chuyển trực tiếp từ "${statusMeta('quotation', from).label}" sang "${statusMeta('quotation', to).label}"`,
      );
      return;
    }
    setPending({ quote: row.quote, kind });
  }

  const reasonKind =
    pending && needsReasonDialog(pending.kind) ? (pending.kind as Exclude<DragTransitionKind, 'send'>) : null;
  const reasonCopy = reasonKind ? REASON_COPY[reasonKind] : null;

  return (
    <>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        {/* Các cột chia đều bề ngang, không cuộn ngang. */}
        <div className={cn('grid gap-3 pb-2', showDrafts ? 'grid-cols-5' : 'grid-cols-4')}>
          {columns.map((status) => (
            <QuoteBoardColumn
              key={status}
              status={status}
              rows={byStatus.get(status) ?? []}
              floorPct={floorPct}
              showOwner={showOwner}
            />
          ))}
        </div>
        <DragOverlay>
          {activeRow && (
            <QuoteBoardCard row={activeRow} floorPct={floorPct} showOwner={showOwner} dragOverlay />
          )}
        </DragOverlay>
      </DndContext>

      <ConfirmDialog
        open={pending?.kind === 'send'}
        onOpenChange={close}
        title={pending ? `Ghi nhận đã gửi ${pending.quote.code}?` : ''}
        description="Báo giá chuyển sang Đã gửi và chỉ đọc."
        confirmLabel="Ghi nhận đã gửi"
        pending={send.isPending}
        onConfirm={() => {
          if (!pending) return;
          close();
          send.mutate({ id: pending.quote.id });
        }}
      />
      <ReasonDialog
        open={!!reasonCopy}
        onOpenChange={close}
        title={pending && reasonCopy ? reasonCopy.title(pending.quote) : ''}
        description={pending && reasonCopy ? reasonCopy.description(pending.quote) : ''}
        label={reasonCopy?.label ?? ''}
        placeholder={reasonCopy?.placeholder}
        confirmLabel={reasonCopy?.confirmLabel ?? ''}
        destructive={reasonCopy?.destructive}
        onConfirm={async (reason) => {
          if (!pending) return;
          if (pending.kind === 'review') await review.mutateAsync({ id: pending.quote.id, reason });
          else if (pending.kind === 'confirm') await confirm.mutateAsync({ id: pending.quote.id, reason });
          else if (pending.kind === 'cancel') await cancel.mutateAsync({ id: pending.quote.id, reason });
        }}
      />
    </>
  );
}
