import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

interface PanelProps {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** Góc phải đầu khối (chú thích, nút, chú giải). */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Khối nội dung trên Việc của tôi: nền sheet, kẻ hairline, tiêu đề serif (không đổ bóng). */
export function Panel({ id, title, description, aside, children, className }: PanelProps) {
  return (
    <section
      aria-labelledby={id}
      className={cn('rounded-xl border border-rule bg-sheet shadow-card', className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3">
        <div>
          <h2 id={id} className="font-serif text-section text-ink">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-caption text-ink-3">{description}</p>}
        </div>
        {aside}
      </header>
      <div className="px-5 pb-4">{children}</div>
    </section>
  );
}

/** Liên kết "Xem tất cả →" ở chân khối. */
export function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-table font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}
