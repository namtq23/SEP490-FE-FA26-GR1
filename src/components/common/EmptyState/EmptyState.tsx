import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  /** Một câu nói chuyện gì, vd "Chưa có báo giá nào." */
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Một nút chính nếu có quyền; không có quyền thì bỏ trống. */
  action?: ReactNode;
  className?: string;
}

/** Trạng thái rỗng: câu ngắn + (tuỳ quyền) một hành động. */
export function EmptyState({ title, description, icon: Icon = Inbox, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-rule-strong bg-sheet px-6 py-12 text-center',
        className,
      )}
    >
      <Icon aria-hidden className="size-8 text-ink-3" strokeWidth={1.5} />
      <div className="max-w-md">
        <p className="text-body font-semibold text-ink">{title}</p>
        {description && <p className="mt-1 text-caption text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}
