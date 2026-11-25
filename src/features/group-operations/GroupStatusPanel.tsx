import { useState } from 'react';
import { Ban, Check, RotateCcw } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge, statusMeta } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ReasonDialog } from '@/features/quotes/components/dialogs/ReasonDialog';
import { CompleteGroupDialog } from './CompleteGroupDialog';
import { GROUP_FLOW, groupActions, type GroupAction, type GroupStatus } from './group-status';
import type { Detail } from './types';

const label = (s: GroupStatus) => statusMeta('groupStatus', s).label;

/**
 * Trạng thái đoàn: thanh tiến trình, nút chuyển bước (Seller phụ trách) và lịch sử chuyển trạng thái.
 * Hệ thống tự chuyển Đang chạy / Chờ feedback theo ngày đi, ngày về.
 */
export function GroupStatusPanel({
  group,
  canAct,
  pending,
  changeStatus,
  onOpenFeedback,
}: {
  group: Detail;
  canAct: boolean;
  pending: boolean;
  /** Trả false khi không lưu được (lỗi đã hiện trên trang). */
  changeStatus: (to: GroupStatus, reason?: string) => Promise<boolean>;
  onOpenFeedback: () => void;
}) {
  const [action, setAction] = useState<GroupAction | null>(null);
  const actions = canAct ? groupActions(group.status, group.hasFeedback) : [];
  const current = GROUP_FLOW.indexOf(group.status);
  const run = async (to: GroupStatus, reason?: string) => {
    if (!(await changeStatus(to, reason))) throw new Error('not saved');
  };
  const close = (open: boolean) => !open && setAction(null);

  return (
    <section
      className="flex flex-col gap-3 rounded-xl border border-rule bg-card p-4"
      aria-label="Trạng thái đoàn"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-section font-semibold text-ink">Trạng thái đoàn</h2>
          <StatusBadge entity="groupStatus" status={group.status} />
        </div>
        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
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
      )}
      {(group.status === 'PREPARING' || group.status === 'RUNNING') && (
        <p className="text-caption text-ink-3">
          Tự chuyển “Đang chạy” vào ngày {group.startDate} và “Chờ feedback” sau ngày {group.endDate}.
        </p>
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

      {action?.to === 'DONE' && (
        <CompleteGroupDialog
          open
          onOpenChange={close}
          groupName={group.name}
          endDate={group.endDate}
          hasFeedback={group.hasFeedback}
          pending={pending}
          onConfirm={(reason) => run('DONE', reason)}
          onOpenFeedback={onOpenFeedback}
        />
      )}
      {action && action.to !== 'DONE' && action.reason === 'required' && (
        <ReasonDialog
          open
          onOpenChange={close}
          title={`${action.label}: ${group.name}?`}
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
      )}
      {action && action.reason === 'none' && (
        <ConfirmDialog
          open
          onOpenChange={close}
          title={`${action.label}: ${group.name}?`}
          description={`Đoàn chuyển sang “${label(action.to)}”.`}
          confirmLabel={action.label}
          pending={pending}
          onConfirm={async () => {
            try {
              await run(action.to);
              setAction(null);
            } catch {
              // Lỗi đã hiện trên trang; giữ hộp thoại để thử lại.
            }
          }}
        />
      )}
    </section>
  );
}
