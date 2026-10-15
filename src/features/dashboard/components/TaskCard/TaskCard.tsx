import { ArrowRight, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { TaskItem } from '../../services/dashboard.types';
import { ConfirmQuoteButton } from './ConfirmQuoteButton';
import { TaskStatusBadge } from './TaskStatusBadge';

/**
 * Thẻ việc cần làm (EXPERIENCE › TaskCard): kẻ trái theo mức khẩn (gold = chờ/sắp hạn, danger = bị trả/quá hạn),
 * đối tượng + lý do + nút đi thẳng tới màn xử lý. Việc xong thì thẻ biến mất (dữ liệu tính lại).
 */
export function TaskCard({ task }: { task: TaskItem }) {
  const { can } = usePermissions();
  const headingId = `task-${task.id}`;
  const urgent = task.urgency !== 'normal';
  return (
    <article
      className="task-card flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3"
      data-urgency={task.urgency}
      aria-labelledby={headingId}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {task.code && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-sm bg-sheet-2 px-1.5 py-0.5 font-mono text-mono text-ink-2">
              {task.code}
            </span>
            {task.status && <TaskStatusBadge status={task.status} />}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h3 id={headingId} className="font-sans text-body font-semibold text-ink">
            {task.title}
          </h3>
          {!task.code && task.status && <TaskStatusBadge status={task.status} />}
        </div>
        <p className="text-caption text-ink-2">{task.reason}</p>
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
        <Button asChild size="sm" variant={urgent ? 'default' : 'outline'}>
          <Link to={task.action.to} aria-describedby={headingId}>
            {task.action.label}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
