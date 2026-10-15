import { clsx } from 'clsx';
import {
  Check,
  CircleSlash,
  Copy,
  FileUp,
  GitBranch,
  Pencil,
  Plus,
  Send,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { formatDateRange, formatDateTime, formatSignedPercent } from '@/lib/format';
import type { Id } from '@/types/common';
import {
  RETURN_REASON_LABELS,
  type ApprovalAction,
  type ApprovalHistory,
} from '../services/price-sheet.types';

const ICONS: Record<ApprovalAction, LucideIcon> = {
  created: Plus,
  copied: Copy,
  imported: FileUp,
  edited: Pencil,
  submitted: Send,
  resubmitted: Send,
  returned: Undo2,
  approved: Check,
  new_version: GitBranch,
  expired: CircleSlash,
};

interface ActivityLogProps {
  history: ApprovalHistory[];
  people: Record<Id, string>;
  seasonName: (seasonId: Id) => string;
  context: { contractCode: string; seasonName: string };
  className?: string;
}

function describe(h: ApprovalHistory, p: ActivityLogProps): string {
  switch (h.action) {
    case 'created':
      return `tạo bảng giá · HĐ ${p.context.contractCode} · ${p.context.seasonName}`;
    case 'copied':
      return `sao chép từ ${h.sourceSeasonId ? p.seasonName(h.sourceSeasonId) : 'mùa khác'} ${formatSignedPercent(h.percent ?? 0, (h.percent ?? 0) % 1 ? 1 : 0)}${h.cellCount ? ` (${h.cellCount} ô)` : ''}`;
    case 'imported':
      return `nhập Excel ${h.cellCount ?? 0} ô`;
    case 'edited':
      return `sửa ${h.cellCount ?? 0} ô`;
    case 'submitted':
      return `gửi duyệt${h.cellCount ? ` (${h.cellCount} ô)` : ''}`;
    case 'resubmitted':
      return 'gửi duyệt lại';
    case 'returned':
      return `trả về: ${h.reason ? RETURN_REASON_LABELS[h.reason].toLowerCase() : 'khác'}${h.note ? ` — ${h.note}` : ''}`;
    case 'approved':
      return `duyệt${h.effectiveFrom && h.effectiveTo ? ` · hiệu lực ${formatDateRange(h.effectiveFrom, h.effectiveTo)}` : ''}${h.note ? ` · ${h.note}` : ''}`;
    case 'new_version':
      return `tạo phiên bản mới${h.note ? ` (${h.note.toLowerCase()})` : ''}`;
    case 'expired':
      return 'hết hiệu lực';
  }
}

/** Lịch sử thao tác (ActivityLog): mới nhất ở trên — ai · việc · lúc. Chỉ đọc. */
export function ActivityLog(props: ActivityLogProps) {
  if (props.history.length === 0)
    return <p className="px-2 py-6 text-center text-caption text-ink-3">Chưa có thao tác nào.</p>;
  return (
    <ol className={clsx('divide-y divide-rule rounded-md border border-rule bg-sheet', props.className)}>
      {props.history.map((h) => {
        const Icon = ICONS[h.action];
        return (
          <li key={h.id} className="flex items-start gap-3 px-3 py-2.5">
            <span
              className={clsx(
                'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border',
                h.action === 'returned'
                  ? 'border-danger text-danger'
                  : h.action === 'approved'
                    ? 'border-success text-success'
                    : 'border-rule-strong text-ink-3',
              )}
            >
              <Icon aria-hidden className="size-3" />
            </span>
            <p className="min-w-0 flex-1 text-table text-ink-2">
              <span className="font-medium text-ink">{props.people[h.actorId] ?? 'Không rõ'}</span>
              <span className="text-ink-3"> · </span>
              {describe(h, props)}
            </p>
            <time dateTime={h.at} className="shrink-0 text-caption text-ink-3 tabular-nums">
              {formatDateTime(h.at)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
