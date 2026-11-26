import { useState, type ReactNode, type Ref } from 'react';
import { Ban, Check, RotateCcw } from 'lucide-react';
import { StatusBadge, statusMeta } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { GroupActionDialog } from './GroupActionDialog';
import { GROUP_FLOW, groupActions, type GroupAction, type GroupStatus } from './group-status';
import type { Detail } from './types';

const label = (s: GroupStatus) => statusMeta('groupStatus', s).label;

/**
 * Trạng thái đoàn: thanh tiến trình, nút chuyển bước (Seller phụ trách) và lịch sử chuyển trạng thái.
 * Hệ thống tự chuyển Đang chạy / Chờ feedback theo ngày đi, ngày về.
 * Có `title` = dùng làm khối đầu trang chi tiết đoàn (tên, partner, ngày, liên kết) để bớt một card.
 */
export function GroupStatusPanel({
  group,
  canAct,
  pending,
  changeStatus,
  onOpenFeedback,
  title,
  subtitle,
  headerActions,
  ref,
}: {
  group: Detail;
  canAct: boolean;
  pending: boolean;
  /** Trả false khi không lưu được (lỗi đã hiện trên trang). */
  changeStatus: (to: GroupStatus, reason?: string) => Promise<boolean>;
  onOpenFeedback: () => void;
  /** Mặc định "Trạng thái đoàn". */
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Nút phụ cạnh nút chuyển trạng thái (vd Về danh sách, Mở báo giá). */
  headerActions?: ReactNode;
  ref?: Ref<HTMLElement>;
}) {
  const [action, setAction] = useState<GroupAction | null>(null);
  const actions = canAct ? groupActions(group.status, group.hasFeedback) : [];
  const current = GROUP_FLOW.indexOf(group.status);
  const run = async (to: GroupStatus, reason?: string) => {
    if (!(await changeStatus(to, reason))) throw new Error('not saved');
  };

  return (
    <section
      ref={ref}
      className="bbk-group-plain flex min-w-0 scroll-mt-4 flex-col gap-3 rounded-xl border border-rule bg-card p-4"
      aria-label={title ? 'Thông tin và trạng thái đoàn' : 'Trạng thái đoàn'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-section font-semibold text-ink">{title ?? 'Trạng thái đoàn'}</h2>
            <StatusBadge entity="groupStatus" status={group.status} />
          </div>
          {subtitle && <div className="text-body-sm text-ink-2">{subtitle}</div>}
        </div>
        {(actions.length > 0 || headerActions) && (
          <div className="flex flex-wrap gap-2">
            {headerActions}
            {actions.map((a) => (
              <Button
                key={a.to}
                size="sm"
                variant={a.destructive ? 'outline' : a.secondary ? 'outline' : 'default'}
                className={cn(a.destructive && 'text-danger')}
                disabled={pending}
                onClick={() => setAction(a)}
              >
                {a.to === 'CANCELLED' ? <Ban aria-hidden /> : a.secondary ? <RotateCcw aria-hidden /> : null}
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {group.status === 'CANCELLED' ? (
        <p className="text-body-sm text-danger">
          Đoàn đã huỷ{group.cancelReason ? `: ${group.cancelReason}` : ''}. Chỉ còn xem.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ol className="flex flex-wrap items-center gap-2" aria-label="Tiến trình đoàn">
            {GROUP_FLOW.map((s, i) => {
              const done = i < current;
              const active = i === current;
              return (
                <li key={s} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
                  {i > 0 && (
                    <span
                      aria-hidden
                      className={cn('h-0.5 w-5 rounded-full', i <= current ? 'bg-success' : 'bg-border')}
                    />
                  )}
                  <span
                    className={cn(
                      'text-body-sm inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 font-semibold',
                      active && 'text-white border-success bg-success shadow-sm',
                      done && 'border-success bg-success/15 text-success',
                      !done && !active && 'border-dashed border-ink-3/40 text-ink-2',
                    )}
                  >
                    {done && <Check aria-hidden className="size-3.5" />}
                    {label(s)}
                  </span>
                </li>
              );
            })}
          </ol>
          {(group.status === 'PREPARING' || group.status === 'RUNNING') && (
            <p className="text-caption text-ink-3">
              Tự chuyển “Đang chạy” ngày {group.startDate} · “Chờ feedback” sau {group.endDate}.
            </p>
          )}
        </div>
      )}

      {group.statusHistory.length > 0 && (
        <details className="text-caption">
          <summary className="cursor-pointer text-ink-2">
            Lịch sử trạng thái ({group.statusHistory.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {group.statusHistory.map((h) => (
              <li key={h.id} className="flex flex-wrap gap-x-2 text-ink-2">
                <span className="text-ink-3">{formatDateTime(h.createdAt)}</span>
                <span className="font-medium text-ink">
                  {h.fromStatus && h.fromStatus !== h.toStatus ? `${label(h.fromStatus)} → ` : ''}
                  {label(h.toStatus)}
                </span>
                <span>· {h.actorId === null ? 'Hệ thống' : (h.actorName ?? `#${h.actorId}`)}</span>
                {h.reason && <span>· {h.reason}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}

      <GroupActionDialog
        group={group}
        action={action}
        pending={pending}
        onClose={() => setAction(null)}
        run={run}
        onOpenFeedback={onOpenFeedback}
      />
    </section>
  );
}
