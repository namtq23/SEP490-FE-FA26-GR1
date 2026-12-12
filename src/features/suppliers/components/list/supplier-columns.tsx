import type { ColumnDef } from '@tanstack/react-table';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { SupplierSummary } from '../../services/supplier-view.types';
import { SUPPLIERS_API } from '../../utils/api-mode';
import { contractBadgeSuffix } from '../../utils/contract-status';
import { SheetCounts } from './SheetCounts';
import { SupplierTypeLabel } from './SupplierTypeIcon';
import { formatDate, formatNumber } from '@/lib/format';

/**
 * Cột danh sách NCC (S06): Tên · Mã · Loại · Hạng/quy mô · HĐ hiện hành · Trạng thái HĐ · Bảng giá · Cập nhật.
 * API thật: bỏ cột Bảng giá — bảng giá/duyệt giá thuộc phần giá (BE-PRC), chưa có ở BE.
 */
/** Cột phụ không xuống dòng; các cột chia đều phần ngang để bảng trải hết màn hình. */
const NARROW = 'whitespace-nowrap';

const allColumns: ColumnDef<SupplierSummary, unknown>[] = [
  {
    id: 'name',
    header: 'Tên NCC',
    meta: { className: 'min-w-56' },
    accessorFn: (r) => r.supplier.name,
    sortingFn: (a, b) => a.original.supplier.name.localeCompare(b.original.supplier.name, 'vi'),
    cell: ({ row }) => <span className="font-medium text-ink">{row.original.supplier.name}</span>,
  },
  {
    id: 'code',
    header: 'Mã',
    meta: { className: NARROW },
    accessorFn: (r) => r.supplier.code,
    cell: ({ getValue }) => <span className="font-mono text-mono text-ink-3">{getValue<string>()}</span>,
  },
  {
    id: 'type',
    header: 'Loại',
    meta: { className: NARROW },
    accessorFn: (r) => SERVICE_TYPE_LABELS[r.supplier.type],
    cell: ({ row }) => <SupplierTypeLabel type={row.original.supplier.type} className="text-ink" />,
  },
  {
    id: 'scale',
    header: 'Hạng / quy mô',
    accessorFn: (r) => r.scale,
    enableSorting: false,
    // Mô tả dài xuống dòng theo từ (không ngắt giữa chữ) để cột không đẩy bảng cuộn ngang.
    cell: ({ getValue }) => (
      <span className="block max-w-48 min-w-28 whitespace-normal text-ink">{getValue<string>()}</span>
    ),
  },
  {
    id: 'contract',
    header: 'HĐ hiện hành',
    meta: { className: NARROW },
    accessorFn: (r) => r.currentContract?.code ?? '',
    cell: ({ row }) =>
      row.original.currentContract ? (
        <span className="font-mono text-mono text-ink-3">{row.original.currentContract.code}</span>
      ) : (
        <span className="text-ink-3">Chưa có HĐ</span>
      ),
  },
  {
    id: 'contractStatus',
    header: 'Trạng thái HĐ',
    meta: { className: NARROW },
    accessorFn: (r) => r.currentContract?.daysLeft ?? -99999,
    cell: ({ row }) => {
      // NCC ngừng: tag "Ngừng" thay trạng thái HĐ (giá đã ẩn khỏi Kho giá).
      if (row.original.supplier.status === 'inactive')
        return <StatusBadge entity="supplier" status="inactive" />;
      const c = row.original.currentContract;
      return c ? <StatusBadge entity="contract" status={c.status} suffix={contractBadgeSuffix(c)} /> : null;
    },
  },
  {
    id: 'sheets',
    header: 'Bảng giá',
    meta: { className: NARROW },
    enableSorting: false,
    cell: ({ row }) => <SheetCounts counts={row.original.sheetCounts} />,
  },
  {
    id: 'rating',
    header: 'Đánh giá',
    // Màn hẹp: nhãn đánh giá xuống dòng dưới điểm thay vì đẩy bảng cuộn ngang.
    meta: { align: 'right', headerAlign: 'right' },
    accessorFn: (r) => r.latestSurvey?.score ?? -1,
    cell: ({ row }) => {
      const sv = row.original.latestSurvey;
      if (!sv || sv.score === null) return <span className="text-ink-3">—</span>;
      return (
        <span className="inline-flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1 tabular-nums">
          <span className="font-semibold text-ink">{formatNumber(sv.score, 2)}</span>
          {sv.verdict && <StatusBadge entity="surveyVerdict" status={sv.verdict} />}
        </span>
      );
    },
  },
  {
    id: 'updated',
    header: 'Cập nhật',
    accessorFn: (r) => r.lastActivityAt,
    meta: { align: 'right', headerAlign: 'right', className: NARROW },
    cell: ({ row }) => (
      <span className="text-ink tabular-nums">{formatDate(row.original.lastActivityAt)}</span>
    ),
  },
];

export const supplierColumns = SUPPLIERS_API ? allColumns.filter((c) => c.id !== 'sheets') : allColumns;

/** Xem gộp theo loại: tiêu đề nhóm đã nói loại dịch vụ nên bỏ cột Loại. */
export const supplierGroupColumns = supplierColumns.filter((c) => c.id !== 'type');
