import { ArrowRight, CircleAlert, Clock3, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { TaskItem } from '../../services/dashboard.types';
import { ConfirmQuoteButton } from './ConfirmQuoteButton';
import { TaskStatusBadge } from './TaskStatusBadge';

const URGENCY = {
  danger: { label: 'Gấp', Icon: CircleAlert, className: 'bg-danger-wash text-danger ring-danger/25' },
  warning: { label: 'Cần làm', Icon: Clock3, className: 'bg-gold-wash text-gold-ink ring-gold/30' },
} as const;

/**
 * Thẻ việc cần làm (EXPERIENCE › TaskCard): nhãn mức khẩn rõ ràng (Gấp đỏ / Cần làm cam) + trạng thái + mã,
 * đối tượng + lý do + nút đi thẳng tới màn xử lý. Chỉ việc Gấp có nút chính. Việc xong thì thẻ biến mất.
 */
/** hideReason: thẻ gọn của Sale — bỏ dòng lý do và mã báo giá xám. */
export function TaskCard({ task, hideReason }: { task: TaskItem; hideReason?: boolean }) {
  const { can } = usePermissions();
  const headingId = `task-${task.id}`;
  const urgency = task.urgency === 'normal' ? null : URGENCY[task.urgency];
  return (
    <article
      className="task-card flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3"
      data-urgency={task.urgency}
      aria-labelledby={headingId}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {urgency && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-semibold ring-1 ring-inset ${urgency.className}`}
            >
              <urgency.Icon aria-hidden className="size-3.5" strokeWidth={2} />
              {urgency.label}
            </span>
          )}
          {task.status && <TaskStatusBadge status={task.status} />}
          {task.code && !hideReason && <span className="text-caption text-ink-3">{task.code}</span>}
        </div>
        <h3 id={headingId} className="mt-0.5 font-sans text-body font-semibold text-ink">
          {task.title}
        </h3>
        {!hideReason && <p className="text-caption text-ink-2">{task.reason}</p>}
        {task.progress && (
          <progress
            value={task.progress.filled}
            max={Math.max(task.progress.total, 1)}
            aria-label={`Đã nhập ${task.progress.filled}/${task.progress.total} ô`}
            className="mt-1 h-1 w-40 appearance-none overflow-hidden rounded-full bg-sheet-2 [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-sheet-2 [&::-webkit-progress-value]:bg-primary"
          />
        )}
        {task.warning && (
          <p className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-sm border border-gold-line bg-gold-wash px-2 py-1 text-caption text-gold-ink">
            <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-gold" />
            {task.warning}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {task.confirmQuote && can('quotes.edit') && <ConfirmQuoteButton quote={task.confirmQuote} />}
        <Button asChild size="sm" variant={task.urgency === 'danger' ? 'default' : 'outline'}>
          <Link to={task.action.to} aria-describedby={headingId}>
            {task.action.label}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
