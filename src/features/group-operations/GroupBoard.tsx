import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge, statusMeta } from '@/components/common/StatusBadge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { GroupActionDialog } from './GroupActionDialog';
import { groupDragAction } from './group-list';
import { GROUP_BOARD_COLUMNS, type GroupAction, type GroupStatus } from './group-status';
import type { Group } from './types';

interface GroupBoardProps {
  groups: Group[];
  onOpen: (id: number) => void;
  /** Seller phụ trách mới kéo được thẻ. */
  canDrag: (g: Group) => boolean;
  pending: boolean;
  /** Trả false khi không lưu được (lỗi đã hiện trên trang). */
  changeStatus: (groupId: number, to: GroupStatus, reason?: string) => Promise<boolean>;
}

const label = (s: GroupStatus) => statusMeta('groupStatus', s).label;

/**
 * "Bảng tiến trình" đoàn: 5 cột theo trạng thái, kéo thẻ sang cột khác gọi đổi trạng thái đoàn
 * (cùng luật và hộp thoại lý do với nút ở chi tiết đoàn). Bấm thẻ để mở đoàn.
 */
export function GroupBoard({ groups, onOpen, canDrag, pending, changeStatus }: GroupBoardProps) {
  const [active, setActive] = useState<Group | null>(null);
  const [drop, setDrop] = useState<{ group: Group; action: GroupAction } | null>(null);
  const byStatus = useMemo(() => {
    const map = new Map<GroupStatus, Group[]>(GROUP_BOARD_COLUMNS.map((s) => [s, []]));
    for (const g of groups) map.get(g.status)?.push(g);
    return map;
  }, [groups]);
  const byId = useMemo(() => new Map(groups.map((g) => [String(g.id), g])), [groups]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const onDragStart = (e: DragStartEvent) => setActive(byId.get(String(e.active.id)) ?? null);
  const onDragEnd = (e: DragEndEvent) => {
    setActive(null);
    const group = byId.get(String(e.active.id));
    if (!group || !e.over) return;
    const to = e.over.id as GroupStatus;
    if (to === group.status) return;
    const action = groupDragAction(group.status, to, !!group.hasFeedback);
    if (!action) {
      toast.error(`Không thể chuyển đoàn từ "${label(group.status)}" sang "${label(to)}"`);
      return;
    }
    setDrop({ group, action });
  };

  return (
    <>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {GROUP_BOARD_COLUMNS.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              groups={byStatus.get(status) ?? []}
              onOpen={onOpen}
              canDrag={canDrag}
            />
          ))}
        </div>
        <DragOverlay>{active && <GroupCard group={active} overlay />}</DragOverlay>
      </DndContext>
      <GroupActionDialog
        group={drop?.group ?? { name: '', endDate: '' }}
        action={drop?.action ?? null}
        pending={pending}
        onClose={() => setDrop(null)}
        run={async (to, reason) => {
          if (!drop || !(await changeStatus(drop.group.id, to, reason))) throw new Error('not saved');
        }}
      />
    </>
  );
}

function BoardColumn({
  status,
  groups,
  onOpen,
  canDrag,
}: {
  status: GroupStatus;
  groups: Group[];
  onOpen: (id: number) => void;
  canDrag: (g: Group) => boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-rule bg-sheet-2"
      aria-label={`Cột ${label(status)}`}
    >
      <div className="flex items-center justify-between border-b border-rule bg-sheet px-3 py-2.5">
        <StatusBadge entity="groupStatus" status={status} />
        <span className="num rounded-full bg-sheet-2 px-2 py-0.5 text-caption text-ink-3">
          {groups.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-32 flex-1 flex-col gap-2.5 border-2 border-dashed border-transparent p-2.5',
          isOver && 'border-ink-3/40 bg-sheet',
        )}
      >
        {groups.length === 0 ? (
          <p className="px-1 py-6 text-center text-caption text-ink-3">Không có đoàn</p>
        ) : (
          groups.map((g) => <DraggableCard key={g.id} group={g} onOpen={onOpen} draggable={canDrag(g)} />)
        )}
      </div>
    </div>
  );
}

function DraggableCard({
  group,
  onOpen,
  draggable,
}: {
  group: Group;
  onOpen: (id: number) => void;
  draggable: boolean;
}) {
  const enabled = draggable && group.status !== 'CANCELLED';
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: group.id,
    disabled: !enabled,
  });
  const card = (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="button"
      tabIndex={0}
      aria-label={`Mở đoàn ${group.name}`}
      onClick={() => onOpen(group.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen(group.id);
      }}
      className={cn(
        'min-w-0 rounded-xl border border-rule bg-sheet p-3 break-words shadow-sm transition-shadow',
        'hover:border-ink-3/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary',
        enabled ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer',
        isDragging && 'opacity-40',
      )}
    >
      <GroupCard group={group} />
    </div>
  );
  if (enabled || group.status === 'CANCELLED') return card;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent>Chỉ Seller phụ trách mới kéo được đoàn này</TooltipContent>
    </Tooltip>
  );
}

/** Nội dung thẻ đoàn — giống thẻ báo giá: tên, đối tác · mã báo giá, ngày đi, số khách. */
function GroupCard({ group: g, overlay }: { group: Group; overlay?: boolean }) {
  const body = (
    <>
      <p className="font-medium text-ink">{g.name}</p>
      <p className="text-caption text-ink-3">
        {g.partnerName}
        {g.quotationNumber && ` · ${g.quotationNumber} v${g.versionNumber}`}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 border-t border-rule/70 pt-2 text-caption text-ink-3">
        <span className="num">
          {formatDate(g.startDate)} – {formatDate(g.endDate)}
        </span>
        <span className="num">{g.guestCount ?? 0} khách</span>
      </div>
      {g.status === 'CANCELLED' && g.cancelReason && (
        <p className="mt-1.5 text-caption text-danger">Huỷ: {g.cancelReason}</p>
      )}
      {g.status === 'AWAITING_FEEDBACK' && (
        <p className="mt-1.5 text-caption text-ink-3">
          {g.hasFeedback ? 'Đã có feedback' : 'Chưa có feedback'}
        </p>
      )}
    </>
  );
  if (overlay)
    return <div className="w-72 rounded-xl border border-ink-3/30 bg-sheet p-3 shadow-lg">{body}</div>;
  return body;
}
