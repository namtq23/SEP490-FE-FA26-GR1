import type { ColumnDef } from '@tanstack/react-table';
import { formatPercent, formatSignedPercent } from '@/lib/format';
import type { CatalogName } from '../../utils/rule-format';
import type { MarkupGroup } from '../../utils/markup-analysis';
import { VerdictBadge } from './VerdictBadge';

/** Cột phân tích markup: phân khúc · hạng sao · mùa · số báo giá · mục tiêu · thực tế · chênh · đánh giá. */
export function markupColumns(name: CatalogName): ColumnDef<MarkupGroup, unknown>[] {
  return [
    { id: 'segment', header: 'Phân khúc', accessorFn: (g) => name('segment', g.segmentId) },
    {
      id: 'star',
      header: 'Hạng sao',
      accessorFn: (g) => (g.starTierId ? name('star_tier', g.starTierId) : 'Không có KS'),
    },
    {
      id: 'season',
      header: 'Mùa',
      accessorFn: (g) => (g.seasonId ? name('season', g.seasonId) : 'Ngoài mùa'),
    },
    {
      accessorKey: 'quotesCount',
      header: 'Số báo giá',
      meta: { align: 'right' },
      cell: ({ row }) => <span className="num">{row.original.quotesCount}</span>,
    },
    {
      id: 'target',
      header: 'Mục tiêu',
      meta: { align: 'right' },
      accessorFn: (g) => g.targetMinPct,
      cell: ({ row }) => (
        <span className="num whitespace-nowrap text-ink-2">
          {row.original.targetMinPct}–{row.original.targetMaxPct}%
        </span>
      ),
    },
    {
      accessorKey: 'actualPct',
      header: 'Thực tế',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <span className="num font-semibold">
          {row.original.actualPct === null ? '—' : formatPercent(row.original.actualPct)}
        </span>
      ),
    },
    {
      accessorKey: 'gapPct',
      header: 'Chênh',
      meta: { align: 'right' },
      cell: ({ row }) => {
        const gap = row.original.gapPct;
        if (gap === null) return <span className="text-ink-3">—</span>;
        return (
          <span className={`num ${gap < 0 ? 'text-danger' : gap > 0 ? 'text-gold-ink' : 'text-ink-3'}`}>
            {gap === 0 ? '0' : formatSignedPercent(gap, 1)}
          </span>
        );
      },
    },
    { id: 'verdict', header: 'Đánh giá', cell: ({ row }) => <VerdictBadge verdict={row.original.verdict} /> },
  ];
}
