import type { ReactNode } from 'react';
import type { TaskItem } from '../../services/dashboard.types';
import { TaskCard } from './TaskCard';

interface TaskListProps {
  id: string;
  title: ReactNode;
  /** Dòng phụ dưới tiêu đề, vd "sắp theo thời gian chờ". */
  description?: string;
  tasks: TaskItem[];
  total?: number;
  /** Tiêu đề nhóm phụ chữ hoa (label), vd "HĐ chưa có giá mùa mới". */
  variant?: 'section' | 'label';
  /** Câu khi nhóm rỗng; bỏ trống = ẩn cả nhóm (trừ khi keepEmpty). */
  emptyText?: string;
  /** Nhóm rỗng vẫn hiện tiêu đề + "0 mục", không thêm câu giải thích. */
  keepEmpty?: boolean;
  /** Thẻ gọn: bỏ dòng lý do xám dưới tiêu đề thẻ. */
  compact?: boolean;
}

/** Nhóm việc có tiêu đề serif + số mục; mỗi việc là một dòng, ngăn bằng đường kẻ mảnh (không khung thẻ). */
export function TaskList({
  id,
  title,
  description,
  tasks,
  total,
  variant = 'section',
  emptyText,
  keepEmpty,
  compact,
}: TaskListProps) {
  if (!tasks.length && !emptyText && !keepEmpty) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          {variant === 'section' ? (
            <h2 id={id} className="font-serif text-section text-ink">
              {title}
            </h2>
          ) : (
            <h3 id={id} className="font-sans text-label text-ink-3">
              {title}
            </h3>
          )}
          {description && <p className="text-caption text-ink-3">{description}</p>}
        </div>
        {variant === 'section' && (
          <span className="text-caption text-ink-3">{total ?? tasks.length} mục</span>
        )}
      </div>
      {tasks.length ? (
        <ul className="divide-y divide-rule border-y border-rule">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard task={task} hideReason={compact} />
            </li>
          ))}
        </ul>
      ) : (
        emptyText && <p className="text-caption text-ink-3">{emptyText}</p>
      )}
    </section>
  );
}
