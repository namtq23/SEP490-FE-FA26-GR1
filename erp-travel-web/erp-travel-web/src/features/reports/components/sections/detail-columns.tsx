import type { ColumnDef } from '@tanstack/react-table';
import { Link } from 'react-router';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatPercent } from '@/lib/format';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { CoverageGap, ReportMetric, ReportQuoteRow } from '../../services/report.types';

interface DetailOptions {
  metric: ReportMetric;
  segmentName: (id: string) => string;
  userName: (id: string) => string;
  canOpenQuotes: boolean;
}

const DATE_FIELD: Record<
  Exclude<ReportMetric, 'coverage'>,
  { key: 'createdAt' | 'sentAt' | 'confirmedAt'; label: string }
> = {
  quotes: { key: 'createdAt', label: 'Ngày tạo' },
  close_rate: { key: 'sentAt', label: 'Ngày gửi' },
  revenue: { key: 'confirmedAt', label: 'Ngày xác nhận' },
  margin: { key: 'confirmedAt', label: 'Ngày xác nhận' },
};

/** Cột bảng chi tiết báo giá theo chỉ số (mã mono · đối tác · phân khúc · Sale · trạng thái · ngày · doanh thu · lãi gộp). */
export function detailColumns(o: DetailOptions): ColumnDef<ReportQuoteRow, unknown>[] {
  const date = DATE_FIELD[o.metric === 'coverage' ? 'quotes' : o.metric];
  return [
    {
      accessorKey: 'code',
      header: 'Mã báo giá',
      cell: ({ row }) =>
        o.canOpenQuotes ? (
          <Link
            to={`/quotes/${row.original.id}`}
            className="font-mono text-mono text-primary hover:underline"
          >
            {row.original.code}
          </Link>
        ) : (
          <span className="font-mono text-mono">{row.original.code}</span>
        ),
    },
    { accessorKey: 'partnerName', header: 'Đối tác' },
    { id: 'segment', header: 'Phân khúc', accessorFn: (r) => o.segmentName(r.segmentId) },
    { id: 'owner', header: 'Sale', accessorFn: (r) => o.userName(r.ownerId) },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => <StatusBadge entity="quotation" status={row.original.status} />,
    },
    {
      id: 'date',
      header: date.label,
      accessorFn: (r) => r[date.key] ?? '',
      cell: ({ row }) => <span className="num">{formatDate(row.original[date.key])}</span>,
    },
    {
      accessorKey: 'revenueUsd',
      header: 'Doanh thu',
      meta: { align: 'right' },
      cell: ({ row }) => <MoneyText value={row.original.revenueUsd || null} currency="USD" />,
    },
    {
      accessorKey: 'grossMarginUsd',
      header: 'Lãi gộp',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <MoneyText value={row.original.revenueUsd ? row.original.grossMarginUsd : null} currency="USD" />
      ),
    },
    {
      accessorKey: 'marginPct',
      header: 'Lãi gộp %',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <span className="num">{row.original.revenueUsd ? formatPercent(row.original.marginPct) : '—'}</span>
      ),
    },
  ];
}

export function gapColumns(regionName: (id: string) => string): ColumnDef<CoverageGap, unknown>[] {
  return [
    { accessorKey: 'supplierName', header: 'Nhà cung cấp' },
    { id: 'type', header: 'Loại', accessorFn: (g) => SERVICE_TYPE_LABELS[g.serviceType] },
    { id: 'region', header: 'Khu vực', accessorFn: (g) => regionName(g.regionId) },
  ];
}
