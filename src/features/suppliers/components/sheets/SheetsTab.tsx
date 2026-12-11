import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDate, formatDateRange } from '@/lib/format';
import type { PriceSheetRow } from '@/features/price-sheets/services/price-sheet-view.types';
import { SheetProgress } from '../profile/SheetProgress';

const columns: ColumnDef<PriceSheetRow, unknown>[] = [
  {
    id: 'season',
    header: 'Mùa',
    accessorFn: (r) => r.seasonName,
    cell: ({ row }) => (
      <span className="font-medium text-ink">
        {row.original.seasonName}
        {row.original.sheet.version > 1 && (
          <span className="ml-1 text-caption font-normal text-ink-3">· v{row.original.sheet.version}</span>
        )}
      </span>
    ),
  },
  {
    id: 'contract',
    header: 'Hợp đồng',
    accessorFn: (r) => r.contractCode,
    cell: ({ getValue }) => <span className="whitespace-nowrap font-mono text-mono text-ink-3">{getValue<string>()}</span>,
  },
  {
    id: 'progress',
    header: 'Tiến độ',
    accessorFn: (r) => (r.progress.total ? r.progress.filled / r.progress.total : 0),
    cell: ({ row }) => (
      <SheetProgress {...row.original.progress} muted={row.original.sheet.status === 'expired'} />
    ),
  },
  {
    id: 'status',
    header: 'Trạng thái',
    accessorFn: (r) => r.sheet.status,
    cell: ({ row }) => <StatusBadge entity="priceSheet" status={row.original.sheet.status} />,
  },
  {
    id: 'effective',
    header: 'Hiệu lực',
    accessorFn: (r) => r.sheet.effectiveFrom ?? '',
    cell: ({ row }) => {
      const s = row.original.sheet;
      return (
        <span className="whitespace-nowrap text-ink-2 tabular-nums">
          {s.effectiveFrom && s.effectiveTo ? formatDateRange(s.effectiveFrom, s.effectiveTo) : '—'}
        </span>
      );
    },
  },
  {
    id: 'updated',
    header: 'Cập nhật',
    meta: { align: 'right' },
    accessorFn: (r) => r.sheet.updatedAt,
    cell: ({ getValue }) => <span className="whitespace-nowrap text-ink-2 tabular-nums">{formatDate(getValue<string>())}</span>,
  },
];

interface SheetsTabProps {
  supplierName: string;
  sheets: PriceSheetRow[] | undefined;
  isLoading: boolean;
  isError: boolean;
  /** "Tạo bảng giá" (chỉ khi có quyền và có HĐ dùng được). */
  newSheetLink: string | null;
}

/** Tab Bảng giá: bảng theo mùa, StatusBadge, bấm dòng mở trình nhập. */
export function SheetsTab({ supplierName, sheets, isLoading, isError, newSheetLink }: SheetsTabProps) {
  const navigate = useNavigate();
  return (
    <section aria-labelledby="sheets-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="sheets-title" className="font-serif text-section text-ink">
            Bảng giá
          </h2>
          <p className="text-caption text-ink-3">Bảng giá = NCC × HĐ × Mùa · bấm dòng để mở trình nhập</p>
        </div>
        {newSheetLink && (
          <Button asChild>
            <Link to={newSheetLink}>
              <Plus aria-hidden />
              Tạo bảng giá
            </Link>
          </Button>
        )}
      </div>
      {isError && <Banner variant="danger" title="Chưa tải được bảng giá của nhà cung cấp — Thử lại" />}
      <DataTable
        caption={`Bảng giá của ${supplierName}`}
        columns={columns}
        data={sheets}
        isLoading={isLoading}
        getRowId={(r) => r.sheet.id}
        onRowClick={(r) => navigate(`/price-sheets/${r.sheet.id}`)}
        initialSorting={[{ id: 'updated', desc: true }]}
        empty={
          <EmptyState
            title="Chưa có bảng giá. Cần ít nhất một HĐ còn hiệu lực"
            action={
              newSheetLink && (
                <Button asChild>
                  <Link to={newSheetLink}>Tạo bảng giá</Link>
                </Button>
              )
            }
          />
        }
      />
    </section>
  );
}
