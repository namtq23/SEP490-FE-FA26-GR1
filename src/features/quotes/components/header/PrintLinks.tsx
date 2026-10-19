import { Printer } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { PRINT_LANGUAGES } from '../../utils/print-labels';

/** "Xem bản in" kèm chọn nhanh ngôn ngữ VI · EN · 中文 (S18). Bản in mở ngoài khung app. */
export function PrintLinks({ quoteId }: { quoteId: string }) {
  const item =
    'inline-flex h-8 items-center px-2.5 text-table hover:bg-sheet-2 hover:text-ink focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';
  return (
    <div
      className="inline-flex items-center overflow-hidden rounded-md border border-rule-strong bg-sheet"
      role="group"
      aria-label="Xem bản in"
    >
      <Link
        to={`/quotes/${quoteId}/print`}
        className={cn(item, 'gap-1.5 border-r border-rule-strong font-medium text-ink')}
      >
        <Printer aria-hidden className="size-4" /> Xem bản in
      </Link>
      {PRINT_LANGUAGES.map((l) => (
        <Link
          key={l.value}
          to={`/quotes/${quoteId}/print?lang=${l.value}`}
          className={cn(item, 'text-ink-2')}
          aria-label={`Xem bản in ${l.value === 'vi' ? 'tiếng Việt' : l.value === 'en' ? 'tiếng Anh' : 'tiếng Trung'}`}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}
