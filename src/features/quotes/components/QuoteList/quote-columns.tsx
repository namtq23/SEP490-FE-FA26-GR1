import type { ColumnDef } from '@tanstack/react-table';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatPercent } from '@/lib/format';
import type { QuotationRow } from '../../services/quotation.service';
import { formatMarginPct } from '../../utils/margin-format';
import { QuoteRowMenu } from './QuoteRowMenu';
import { statusMeta } from '@/components/common/StatusBadge/status-map';
import { groupHref } from '../../utils/group-link';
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
  /** Người đang xem: báo giá do chính họ tạo ghi thêm "(bạn)" ở cột Người tạo. */
  currentUserId?: string;
  /** Đang lọc theo một tab trạng thái → mọi dòng cùng trạng thái, ẩn cột cho đỡ lặp. */
  showStatus?: boolean;
}

export function quoteColumns({
  floorPct,
  currentUserId,
  showStatus = true,
}: ColumnOptions): ColumnDef<QuotationRow, unknown>[] {
  const columns: ColumnDef<QuotationRow, unknown>[] = [
    {
      // Hai hàng (mật độ comfort): tên tour + liên kết phiên bản · đối tác bên dưới — mọi dòng cao bằng nhau.
      // Đối tác nằm chung ô (như "Mã / đối tác" ở Yêu cầu tour) để bảng của Quản lý/Tổng quản không tràn ngang.
      id: 'tour',
      header: 'Báo giá / đối tác',
      accessorFn: (r) => r.quote.tourName,
      meta: { className: 'min-w-72' },
      cell: ({ row }) => {
        const q = row.original.quote;
        return (
          <div className="max-w-[22rem] min-w-0">
            <span className="flex h-6 items-center gap-2 whitespace-nowrap">
              <Link
                to={`/quotes/${q.id}`}
                title={q.tourName}
                className="min-w-0 truncate font-medium text-ink underline-offset-2 hover:underline focus-visible:underline"
              >
                {q.tourName}
              </Link>
              <ApprovalBadge quote={q} className="shrink-0 py-0 leading-5" />
              {!showStatus && row.original.versionInfo?.appliedId && (
                <Link
                  to={`/quotes/${row.original.versionInfo.appliedId}`}
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 text-xs text-primary hover:underline"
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
                    className="shrink-0 text-xs text-primary hover:underline"
                  >
                    Bản mới nhất v{row.original.versionInfo.latestNumber} ·{' '}
                    {versionStatus[row.original.versionInfo.latestStatus ?? ''] ??
                      row.original.versionInfo.latestStatus}
                  </Link>
                )}
            </span>
            <span title={q.partnerName} className="block truncate text-caption text-ink-3">
              {q.partnerName}
            </span>
          </div>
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
      meta: { align: 'right', headerAlign: 'right' },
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
      meta: { align: 'right', headerAlign: 'right' },
      cell: ({ row }) => <MoneyText value={row.original.pricePerPaxUsd} currency="USD" hideSymbol />,
    },
    {
      id: 'margin',
      header: 'Lãi gộp',
      accessorFn: (r) => r.marginPct,
      meta: { align: 'right', headerAlign: 'right' },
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
  // Người tạo báo giá (sale) — luôn hiện: danh sách của sale có cả báo giá được chia sẻ và bản đã xác nhận của người khác.
  columns.push({
    id: 'owner',
    header: 'Người tạo',
    accessorFn: (r) => r.ownerName,
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {row.original.ownerName}
        {currentUserId !== undefined && String(row.original.quote.ownerId) === currentUserId && (
          <span className="text-caption text-ink-3"> (bạn)</span>
        )}
      </span>
    ),
    meta: { align: 'right', headerAlign: 'right' },
  });
  if (showStatus) {
    columns.push({
      id: 'status',
      header: 'Trạng thái',
      accessorFn: (r) => r.quote.status,
      cell: ({ row }) => (
        // Hai hàng như ô Báo giá / đối tác: trạng thái ở trên, đoàn + phiên bản áp dụng ở dưới — cột hẹp lại,
        // mọi dòng vẫn cao bằng nhau (mật độ comfort).
        <div className="flex flex-col items-start whitespace-nowrap">
          <StatusBadge entity="quotation" status={row.original.quote.status} className="h-6 py-0" />
          {(row.original.quote.status === 'confirmed' || row.original.versionInfo?.appliedId) && (
            <div className="flex items-center gap-2 text-caption">
              {/* Chữ nhỏ không viền (thay badge) để dòng 2 thấp như dòng đối tác — mọi dòng cao bằng nhau. */}
              {row.original.quote.status === 'confirmed' &&
                row.original.quote.groupId &&
                row.original.quote.groupStatus && (
                  <Link
                    to={groupHref(row.original.quote.groupId)}
                    onClick={(e) => e.stopPropagation()}
                    className="text-ink-2 hover:text-primary hover:underline"
                    aria-label="Mở đoàn của báo giá này"
                  >
                    Đoàn: {statusMeta('groupStatus', row.original.quote.groupStatus).label}
                  </Link>
                )}
              {row.original.versionInfo?.appliedId && (
                <Link
                  to={`/quotes/${row.original.versionInfo.appliedId}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-primary hover:underline"
                  title={`Đang áp dụng v${row.original.versionInfo.appliedNumber}`}
                >
                  Áp dụng v{row.original.versionInfo.appliedNumber}
                </Link>
              )}
            </div>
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
