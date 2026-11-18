import { ArrowRight, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { TaskItem, TaskKind } from '../../services/dashboard.types';
import { ConfirmQuoteButton } from './ConfirmQuoteButton';

/** Tên nhóm theo loại việc. Việc khẩn (danger) luôn gom vào nhóm "Cần xử lý ngay" đứng đầu. */
const GROUP_TITLE: Partial<Record<TaskKind, string>> = {
  quote_waiting: 'Chờ đối tác phản hồi',
  quote_draft: 'Báo giá đang soạn',
  sheet_returned: 'Bảng giá bị trả về',
  sheet_draft: 'Bảng giá đang nhập',
  contract_missing_sheet: 'HĐ chưa có giá mùa mới',
  survey_draft: 'Phiếu khảo sát đang làm',
  approval_pending: 'Chờ duyệt',
  survey_to_review: 'Phiếu khảo sát chờ nhận xét',
  shared_rule_pending: 'Quy tắc dùng chung chờ duyệt',
};

/** Thứ tự nhóm (sau "Cần xử lý ngay"): việc chờ người khác phản hồi / chờ duyệt trước việc tự soạn dở. */
const GROUP_ORDER: TaskKind[] = [
  'quote_waiting',
  'quote_draft',
  'approval_pending',
  'sheet_returned',
  'survey_to_review',
  'shared_rule_pending',
  'sheet_draft',
  'contract_missing_sheet',
  'survey_draft',
];

interface Group {
  key: string;
  title: string;
  urgent: boolean;
  tasks: TaskItem[];
}

function groupTasks(tasks: TaskItem[]): Group[] {
  const urgent = tasks.filter((t) => t.urgency === 'danger');
  const groups: Group[] = urgent.length
    ? [{ key: 'urgent', title: 'Cần xử lý ngay', urgent: true, tasks: urgent }]
    : [];
  for (const t of tasks) {
    if (t.urgency === 'danger') continue;
    let g = groups.find((x) => x.key === t.kind);
    if (!g) {
      g = { key: t.kind, title: GROUP_TITLE[t.kind] ?? 'Việc khác', urgent: false, tasks: [] };
      groups.push(g);
    }
    g.tasks.push(t);
  }
  const rank = (g: Group) => (g.urgent ? -1 : GROUP_ORDER.indexOf(g.key as TaskKind));
  return groups.sort((a, b) => rank(a) - rank(b));
}

/** Báo giá: tiêu đề dạng "Đối tác · Tour" → tách để tên tour đứng đầu, đối tác xuống dòng phụ. */
function splitTitle(t: TaskItem): { main: string; lead?: string } {
  if (t.kind !== 'quote_draft' && t.kind !== 'quote_waiting') return { main: t.title };
  const i = t.title.indexOf(' · ');
  return i < 0 ? { main: t.title } : { lead: t.title.slice(0, i), main: t.title.slice(i + 3) };
}

function TaskRow({ task, urgent }: { task: TaskItem; urgent: boolean }) {
  const { can } = usePermissions();
  const headingId = `task-${task.id}`;
  const { main, lead } = splitTitle(task);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 transition-colors hover:bg-sheet-2/60">
      <div className="min-w-0 flex-1 basis-full sm:basis-0">
        <Link
          id={headingId}
          to={task.action.to}
          className="line-clamp-2 block font-medium text-ink underline-offset-2 hover:underline sm:truncate"
        >
          {main}
        </Link>
        <p className={cn('mt-0.5 text-caption', urgent ? 'text-danger' : 'text-ink-3')}>
          {lead && <span className="text-ink-2">{lead} · </span>}
          {task.reason}
          {task.code && <span className="whitespace-nowrap text-ink-3"> · {task.code}</span>}
        </p>
        {task.warning && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-caption text-gold-ink">
            <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-gold" />
            {task.warning}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {task.confirmQuote && can('quotes.edit') && <ConfirmQuoteButton quote={task.confirmQuote} />}
        <Button asChild size="sm" variant={urgent ? 'default' : 'ghost'}>
          <Link to={task.action.to} aria-describedby={headingId}>
            {task.action.label}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </Button>
      </div>
    </li>
  );
}

/**
 * Danh sách việc một khung, chia nhóm theo loại việc: tiêu đề nhóm đã nói trạng thái nên từng dòng không cần nhãn.
 * Nhóm "Cần xử lý ngay" (việc quá hạn / bị trả) đứng đầu, chấm đỏ + chữ ngữ cảnh đỏ.
 */
export function TaskGroups({ id, title, tasks }: { id: string; title: string; tasks: TaskItem[] }) {
  const groups = groupTasks(tasks);
  return (
    <section
      aria-labelledby={id}
      className="overflow-hidden rounded-xl border border-rule bg-sheet shadow-card"
    >
      {/* Tiêu đề nằm trong khung (giống khối bên phải) để mép trên hai cột thẳng hàng. */}
      <header className="flex items-baseline justify-between gap-3 px-5 pt-4 pb-2">
        <h2 id={id} className="text-section text-ink">
          {title}
        </h2>
        <span className="text-caption text-ink-3">{tasks.length} việc</span>
      </header>
      <div>
        {groups.map((g, i) => (
          <div key={g.key} className={cn('border-t border-rule', i === 0 && 'border-t-0')}>
            <h3
              className={cn(
                'flex items-center gap-2 px-5 pt-3 pb-1 text-caption font-semibold',
                g.urgent ? 'text-danger' : 'text-ink-2',
              )}
            >
              <span
                aria-hidden
                className={cn('size-2 rounded-full', g.urgent ? 'bg-danger' : 'bg-rule-strong')}
              />
              {g.title}
              <span className="font-normal text-ink-3">{g.tasks.length}</span>
            </h3>
            <ul className="divide-y divide-rule">
              {g.tasks.map((t) => (
                <TaskRow key={t.id} task={t} urgent={g.urgent} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
