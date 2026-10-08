import { clsx } from 'clsx';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/lib/format';
import type { SharedRule, SharedRuleStatus } from '../../services/rule.types';

export type SharedFilter = SharedRuleStatus | 'all';

const FILTERS: { value: SharedFilter; label: string }[] = [
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'draft', label: 'Nháp' },
  { value: 'all', label: 'Tất cả' },
];

interface SharedRuleListProps {
  rules: SharedRule[];
  filter: SharedFilter;
  onFilter: (f: SharedFilter) => void;
  selectedId?: string;
  onSelect: (id: string) => void;
  userName: (id: string) => string;
  /** Quy tắc sàn lãi gộp đang chi phối cảnh báo. */
  activeFloorId?: string;
}

/** Cột trái màn Quy tắc dùng chung: lọc theo trạng thái + danh sách đề xuất. */
export function SharedRuleList({
  rules,
  filter,
  onFilter,
  selectedId,
  onSelect,
  userName,
  activeFloorId,
}: SharedRuleListProps) {
  const count = (s: SharedFilter) =>
    s === 'all' ? rules.length : rules.filter((r) => r.status === s).length;
  const rows = rules
    .filter((r) => filter === 'all' || r.status === filter)
    .sort((a, b) => (b.proposedAt ?? b.updatedAt).localeCompare(a.proposedAt ?? a.updatedAt));
  return (
    <div className="flex min-h-0 flex-col border-r border-rule">
      <div
        className="flex flex-wrap gap-1.5 border-b border-rule p-3"
        role="group"
        aria-label="Lọc theo trạng thái"
      >
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => onFilter(f.value)}
            className={clsx(
              'inline-flex h-7 items-center gap-1 rounded-sm border px-2 text-table focus-visible:outline-2 focus-visible:outline-ring',
              filter === f.value
                ? 'border-primary bg-primary text-on-primary'
                : 'border-rule-strong bg-sheet text-ink-2 hover:bg-sheet-2',
            )}
          >
            {f.label}
            <span className="num text-caption opacity-80">{count(f.value)}</span>
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="p-4 text-table text-ink-3">Không có quy tắc nào ở trạng thái này.</p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto" aria-label="Quy tắc dùng chung">
          {rows.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onSelect(r.id)}
                aria-current={selectedId === r.id ? 'true' : undefined}
                className={clsx(
                  'grid w-full gap-1 border-b border-rule px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                  selectedId === r.id ? 'border-l-2 border-l-primary bg-primary-wash' : 'hover:bg-sheet-2',
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-ink">{r.name}</span>
                  <StatusBadge entity="sharedRule" status={r.status} />
                </span>
                <span className="flex justify-between gap-2 text-caption text-ink-3">
                  <span>
                    <span className="font-mono">{r.code}</span> · {userName(r.proposedBy)}
                  </span>
                  <span className="num">
                    {r.status === 'approved' || r.status === 'rejected'
                      ? `${r.status === 'approved' ? 'duyệt' : 'từ chối'} ${formatDate(r.decidedAt)}`
                      : formatDate(r.proposedAt ?? r.updatedAt)}
                  </span>
                </span>
                {r.id === activeFloorId && (
                  <span className="text-caption text-primary-ink">
                    Đang chi phối cảnh báo lãi gộp mọi báo giá
                  </span>
                )}
                {r.status === 'rejected' && r.rejectReason && (
                  <span className="line-clamp-2 text-caption text-ink-2 italic">{r.rejectReason}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
