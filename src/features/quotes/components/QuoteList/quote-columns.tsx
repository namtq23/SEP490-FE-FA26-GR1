import type { ColumnDef } from '@tanstack/react-table';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatPercent } from '@/lib/format';
import type { QuotationRow } from '../../services/quotation.service';
import { formatMarginPct } from '../../utils/margin-format';
import { countryName } from '@/lib/places';
import { revisionLabel } from '../../utils/revision';
import { QuoteRowMenu } from './QuoteRowMenu';
import { ApprovalBadge } from './ApprovalBadge';

const versionStatus: Record<string, string> = {
  DRAFT: 'Nháp',
  READY: 'Nháp',
  SENT: 'Đã gửi',
  UNDER_REVIEW: 'Đang xem xét',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã huỷ',
  ARCHIVED: 'Đã lưu trữ',
};

interface ColumnOptions {
  /** Sàn lãi gộp % — lãi dưới sàn hiển thị gold-ink + tam giác. */
  floorPct: number | null;
  /** Quản lý / Tổng quản xem tất cả → thêm cột Sale. */
  showOwner: boolean;
  /** Đang lọc theo một tab trạng thái → mọi dòng cùng trạng thái, ẩn cột cho đỡ lặp. */
  showStatus?: boolean;
}

export function quoteColumns({
  floorPct,
  showOwner,
  showStatus = true,
}: ColumnOptions): ColumnDef<QuotationRow, unknown>[] {
  const columns: ColumnDef<QuotationRow, unknown>[] = [
    {
      // Ô chính 2 dòng: Sale nhận ra báo giá qua tour + đối tác + ngày đi, mã chỉ để tra cứu.
      id: 'tour',
      header: 'Báo giá',
      accessorFn: (r) => r.quote.tourName,
      meta: { className: 'min-w-72' },
      cell: ({ row }) => {
        const q = row.original.quote;
        return (
          <span className="flex max-w-[30rem] flex-col">
            <Link
              to={`/quotes/${q.id}`}
              className="font-medium text-ink underline-offset-2 hover:underline focus-visible:underline"
            >
              {q.tourName}
            </Link>
            <span className="text-caption text-ink-3">
              {q.partnerName}
              {q.partnerCountry && ` · ${countryName(q.partnerCountry)}`}
              {` · ${q.code}`}
              {row.original.versionInfo
                ? ` · v${q.revision + 1} · ${row.original.versionInfo.count} phiên bản`
                : q.revision > 0 && ` · ${revisionLabel(q.revision)}`}
            </span>
            <ApprovalBadge quote={q} />
            {!showStatus && row.original.versionInfo?.appliedId && (
              <Link
                to={`/quotes/${row.original.versionInfo.appliedId}`}
                onClick={(e) => e.stopPropagation()}
                className="block text-xs text-primary hover:underline"
              >
                Đang áp dụng v{row.original.versionInfo.appliedNumber}
              </Link>
            )}
            {row.original.versionInfo?.latestId !== undefined &&
              String(row.original.versionInfo.latestId) !== q.id &&
              row.original.versionInfo.latestStatus !== 'ARCHIVED' && (
                <Link
                  to={`/quotes/${row.original.versionInfo.latestId}`}
                  onClick={(e) => e.stopPropagation()}
                  className="block text-xs text-primary hover:underline"
                >
                  Bản mới nhất v{row.original.versionInfo.latestNumber} ·{' '}
                  {versionStatus[row.original.versionInfo.latestStatus ?? ''] ??
                    row.original.versionInfo.latestStatus}
                </Link>
              )}
          </span>
        );
      },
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
  if (showStatus) {
    columns.push({
      id: 'status',
      header: 'Trạng thái',
      accessorFn: (r) => r.quote.status,
      cell: ({ row }) => (
        <div className="space-y-1">
          <StatusBadge entity="quotation" status={row.original.quote.status} />
          {row.original.quote.status === 'confirmed' && row.original.quote.fulfilmentStage && (
            <StatusBadge entity="quotationStage" status={row.original.quote.fulfilmentStage} />
          )}
          {row.original.versionInfo?.appliedId && (
            <Link
              to={`/quotes/${row.original.versionInfo.appliedId}`}
              onClick={(e) => e.stopPropagation()}
              className="block text-xs text-primary hover:underline"
            >
              Đang áp dụng v{row.original.versionInfo.appliedNumber}
            </Link>
          )}
        </div>
      ),
    });
  }
  columns.push({
    id: 'actions',
    header: () => <span className="sr-only">Thao tác</span>,
    enableSorting: false,
    meta: { className: 'w-10' },
    cell: ({ row }) => <QuoteRowMenu quote={row.original.quote} />,
  });
  return columns;
}
