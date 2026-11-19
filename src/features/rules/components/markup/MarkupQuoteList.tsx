import { X } from 'lucide-react';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDate, formatPercent } from '@/lib/format';
import type { MarkupGroup } from '../../utils/markup-analysis';
import type { CatalogName } from '../../utils/rule-format';

/** Báo giá đóng góp vào một nhóm markup (bấm dòng ở bảng phân tích). */
export function MarkupQuoteList({
  group,
  name,
  canOpenQuotes,
  onClose,
}: {
  group: MarkupGroup;
  name: CatalogName;
  canOpenQuotes: boolean;
  onClose: () => void;
}) {
  const title = [
    name('segment', group.segmentId),
    group.starTierId ? name('star_tier', group.starTierId) : null,
    group.seasonId ? name('season', group.seasonId) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <section
      aria-label={`Báo giá đóng góp: ${title}`}
      className="rounded-xl border border-rule bg-sheet shadow-card"
    >
      <header className="flex items-center justify-between gap-2 border-b border-rule px-4 py-2">
        <h3 className="text-table font-semibold text-ink">
          Báo giá đóng góp · {title} <span className="font-normal text-ink-3">({group.quotes.length})</span>
        </h3>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng danh sách báo giá">
          <X aria-hidden />
        </Button>
      </header>
      <ul className="divide-y divide-rule">
        {group.quotes.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-table">
            {canOpenQuotes ? (
              <Link to={`/quotes/${q.id}`} className="font-mono text-mono text-primary hover:underline">
                {q.code}
              </Link>
            ) : (
              <span className="font-mono text-mono text-ink-2">{q.code}</span>
            )}
            <span className="min-w-40 flex-1 text-ink">{q.partnerName}</span>
            <span className="num text-ink-2">Khởi hành {formatDate(q.departureDate)}</span>
            <StatusBadge entity="quotation" status={q.status} />
            <span className="num w-20 text-right font-semibold">
              {q.markupPct === null ? '—' : formatPercent(q.markupPct)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
