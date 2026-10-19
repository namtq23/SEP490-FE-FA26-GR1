import type { ColumnDef } from '@tanstack/react-table';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatPercent } from '@/lib/format';
import type { QuotationRow } from '../../services/quotation.service';
import { formatMarginPct } from '../../utils/margin-format';
import { countryName } from '@/lib/places';
import { cn } from '@/lib/utils';
import { revisionLabel } from '../../utils/revision';
import { QuoteRowMenu } from './QuoteRowMenu';

interface ColumnOptions {
  /** Sàn lãi gộp % — lãi dưới sàn hiển thị gold-ink + tam giác. */
  floorPct: number | null;
  /** Quản lý / Tổng quản xem tất cả → thêm cột Sale. */
  showOwner: boolean;
}

export function quoteColumns({ floorPct, showOwner }: ColumnOptions): ColumnDef<QuotationRow, unknown>[] {
  const columns: ColumnDef<QuotationRow, unknown>[] = [
    {
      id: 'code',
      header: 'Mã',
      accessorFn: (r) => `${r.quote.code}-${r.quote.revision}`,
      cell: ({ row }) => {
        const q = row.original.quote;
        return (
          <span className="whitespace-nowrap">
            <Link
              to={`/quotes/${q.id}`}
              className="font-mono text-mono text-primary underline-offset-2 hover:underline"
            >
              {q.code}
            </Link>
            {q.revision > 0 && (
              <span className="ml-1.5 font-mono text-mono text-ink-3">· {revisionLabel(q.revision)}</span>
            )}
          </span>
        );
      },
    },
    {
      id: 'partner',
      header: 'Đối tác',
      accessorFn: (r) => r.quote.partnerName,
      cell: ({ row }) => {
        const q = row.original.quote;
        return (
          <span
            className={showOwner ? 'block max-w-40 truncate' : 'block max-w-44 truncate'}
            title={q.partnerName}
          >
            {q.partnerName}
            {q.partnerCountry && <span className="text-ink-3"> · {countryName(q.partnerCountry)}</span>}
          </span>
        );
      },
    },
    {
      id: 'tour',
      header: 'Tour',
      accessorFn: (r) => r.quote.tourName,
      cell: ({ row }) => (
        <span
          className={showOwner ? 'block max-w-44 truncate' : 'block max-w-52 truncate'}
          title={row.original.quote.tourName}
        >
          {row.original.quote.tourName}
        </span>
      ),
    },
    {
      id: 'departure',
      header: 'Khởi hành',
      accessorFn: (r) => r.quote.departureDate,
      cell: ({ row }) => <span className="num">{formatDate(row.original.quote.departureDate)}</span>,
    },
    {
      id: 'pax',
      header: 'Pax',
      accessorFn: (r) => r.quote.pax,
      meta: { align: 'right' },
      cell: ({ row }) => {
        const q = row.original.quote;
        return (
          <span className="num">
            {q.pax}
            {q.groupFoc > 0 && ` + ${q.groupFoc} FOC`}
          </span>
        );
      },
    },
    {
      id: 'price',
      header: 'Giá/pax US$',
      accessorFn: (r) => r.pricePerPaxUsd,
      meta: { align: 'right' },
      cell: ({ row }) => <MoneyText value={row.original.pricePerPaxUsd} currency="USD" hideSymbol />,
    },
    {
      id: 'margin',
      header: 'Lãi gộp',
      accessorFn: (r) => r.marginPct,
      meta: { align: 'right' },
      cell: ({ row }) => {
        const pct = row.original.marginPct;
        const below = floorPct !== null && row.original.pricePerPaxUsd > 0 && pct < floorPct;
        return below ? (
          <span className="num inline-flex items-center gap-1 text-gold-ink">
            <TriangleAlert aria-hidden className="size-3.5 text-gold" strokeWidth={1.75} />
            {formatMarginPct(pct, floorPct)}
            <span className="sr-only"> — dưới sàn {formatPercent(floorPct, 0)}</span>
          </span>
        ) : (
          <span className="num">{formatPercent(pct)}</span>
        );
      },
    },
  ];
  if (showOwner) {
    columns.push({
      id: 'owner',
      header: 'Sale',
      accessorFn: (r) => r.ownerName,
      cell: ({ row }) => <span className="whitespace-nowrap">{row.original.ownerName}</span>,
    });
  }
  columns.push(
    {
      id: 'status',
      header: 'Trạng thái',
      accessorFn: (r) => r.quote.status,
      cell: ({ row }) => <StatusBadge entity="quotation" status={row.original.quote.status} />,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Thao tác</span>,
      enableSorting: false,
      meta: { className: 'w-10' },
      cell: ({ row }) => <QuoteRowMenu quote={row.original.quote} />,
    },
  );
  if (showOwner) {
    // Thêm cột Sale → bảng chật hơn: thu lề ngang của mọi cột (px-3 → px-2).
    columns.forEach((c) => (c.meta = { ...c.meta, className: cn(c.meta?.className, 'px-2') }));
  }
  return columns;
}
