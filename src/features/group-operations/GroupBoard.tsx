import { StatusBadge, statusMeta } from '@/components/common/StatusBadge';
import { cn } from '@/lib/utils';
import { GROUP_BOARD_COLUMNS } from './group-status';
import type { Group } from './types';

/**
 * Kanban đoàn theo 5 trạng thái. Chỉ để xem nhanh và mở đoàn; đổi trạng thái làm trong chi tiết đoàn
 * (có kiểm tra lý do, feedback) chứ không kéo thả.
 */
export function GroupBoard({ groups, onOpen }: { groups: Group[]; onOpen: (id: number) => void }) {
  return (
    <div
      className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5"
      role="list"
      aria-label="Bảng đoàn theo trạng thái"
    >
      {GROUP_BOARD_COLUMNS.map((status) => {
        const items = groups.filter((g) => g.status === status);
        return (
          <section
            key={status}
            role="listitem"
            aria-label={`Cột ${statusMeta('groupStatus', status).label}`}
            className="flex min-w-56 flex-col gap-2 rounded-xl border border-rule bg-sheet p-2.5"
          >
            <header className="flex items-center justify-between gap-2 px-1">
              <StatusBadge entity="groupStatus" status={status} />
              <span className="text-caption text-ink-3">{items.length}</span>
            </header>
            {items.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onOpen(g.id)}
                className={cn(
                  'flex flex-col gap-1 rounded-lg border border-rule bg-card p-2.5 text-left shadow-xs',
                  'hover:border-primary focus-visible:outline-2 focus-visible:outline-primary',
                )}
              >
                <strong className="text-body-sm text-ink">{g.name}</strong>
                <span className="text-caption text-ink-2">{g.partnerName}</span>
                <span className="text-caption text-ink-3">
                  {g.startDate} → {g.endDate}
                  {g.quotationNumber ? ` · ${g.quotationNumber} v${g.versionNumber}` : ''}
                </span>
              </button>
            ))}
            {!items.length && <p className="px-1 text-caption text-ink-3">Trống</p>}
          </section>
        );
      })}
    </div>
  );
}
