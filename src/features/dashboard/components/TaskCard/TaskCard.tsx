import { ChevronRight, CircleAlert, CircleArrowRight, CircleDot, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { TaskItem } from '../../services/dashboard.types';
import { ConfirmQuoteButton } from './ConfirmQuoteButton';
import { taskStatusLabel } from './TaskStatusBadge';

/** Mức khẩn chỉ còn biểu tượng tròn; chữ ("Gấp"/"Cần làm") cho trình đọc màn hình. */
const URGENCY = {
  danger: { label: 'Gấp', Icon: CircleAlert, className: 'bg-danger-wash text-danger ring-danger/25' },
  warning: { label: 'Cần làm', Icon: CircleArrowRight, className: 'bg-gold-wash text-gold-ink ring-gold/30' },
  normal: { label: 'Theo dõi', Icon: CircleDot, className: 'bg-sheet-2 text-ink-3 ring-rule' },
} as const;

/**
 * Thẻ việc dạng một dòng (không khung): biểu tượng mức khẩn + tiêu đề cùng hàng, nút đi tới màn xử lý bên phải.
 * Rê chuột hoặc Tab tới dòng → tooltip nói còn thiếu gì (lý do, trạng thái, mã, tiến độ). Việc xong thì dòng biến mất.
 * hideReason: thẻ gọn của Sale — lý do vốn đã chỉ nằm trong tooltip, giữ prop để tương thích.
 */
export function TaskCard({ task }: { task: TaskItem; hideReason?: boolean }) {
  const { can } = usePermissions();
  const headingId = `task-${task.id}`;
  const urgency = URGENCY[task.urgency];
  const meta = [task.status && taskStatusLabel(task.status), task.code].filter(Boolean).join(' · ');
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <article
          tabIndex={0}
          className="task-card flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          data-urgency={task.urgency}
          aria-labelledby={headingId}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={cn(
                  'inline-flex size-6 shrink-0 items-center justify-center rounded-full ring-1 ring-inset',
                  urgency.className,
                )}
              >
                <urgency.Icon aria-hidden className="size-3.5" strokeWidth={2} />
                <span className="sr-only">{urgency.label}</span>
              </span>
              <h3 id={headingId} className="min-w-0 truncate font-sans text-body font-medium text-ink-2">
                {task.title}
              </h3>
            </div>
            {task.warning && (
              <p className="inline-flex items-center gap-1.5 pl-[2.125rem] text-caption text-gold-ink">
                <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-gold" />
                {task.warning}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {task.confirmQuote && can('quotes.edit') && <ConfirmQuoteButton quote={task.confirmQuote} />}
            <Button asChild size="icon-sm" variant="ghost" className="text-ink">
              <Link to={task.action.to} aria-label={task.action.label} aria-describedby={headingId}>
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            </Button>
          </div>
        </article>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="start" sideOffset={4} className="max-w-sm text-left">
        <p className="font-semibold">
          {urgency.label} · {task.action.label}
        </p>
        <p>{task.reason}</p>
        {meta && <p className="text-background/75">{meta}</p>}
        {task.progress && (
          <p className="text-background/75">
            Đã nhập {task.progress.filled}/{task.progress.total} ô
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
