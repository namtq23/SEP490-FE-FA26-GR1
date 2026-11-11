import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ProfileCardProps {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  /** Bỏ đệm thân thẻ (bảng tràn sát mép). */
  flush?: boolean;
  className?: string;
}

/** Khối của tab Tổng quan: nền sheet, kẻ hairline, tiêu đề serif; không đổ bóng. */
export function ProfileCard({ id, title, aside, children, flush, className }: ProfileCardProps) {
  return (
    <section
      aria-labelledby={id}
      className={cn('overflow-hidden rounded-xl border border-rule bg-sheet shadow-card', className)}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-3 border-b border-rule px-5 py-3.5">
        <h2 id={id} className="font-serif text-section text-ink">
          {title}
        </h2>
        {aside}
      </header>
      <div className={flush ? undefined : 'px-5 py-4'}>{children}</div>
    </section>
  );
}

/** Dòng nhãn — giá trị (khối Thông tin). */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-rule py-2.5 last:border-b-0">
      <dt className="shrink-0 text-table whitespace-nowrap text-ink-3">{label}</dt>
      <dd className="text-right text-table text-ink">{children}</dd>
    </div>
  );
}
