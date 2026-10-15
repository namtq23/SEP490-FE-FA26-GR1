import type { ColumnDef } from '@tanstack/react-table';
import { FileText, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import type { PriceSheetRow } from '@/features/price-sheets/services/price-sheet-view.types';
import { CONTRACT_KIND_LABELS } from '../../services/contract.types';
import type { ContractView, SupplierProfile } from '../../services/supplier-view.types';
import { contractBadgeSuffix, contractSelectable } from '../../utils/contract-status';

interface ContractsTabProps {
  profile: SupplierProfile;
  sheets: PriceSheetRow[];
  canEdit: boolean;
  canSheets: boolean;
  /** Mở Sheet HĐ (trang hồ sơ giữ một Sheet duy nhất). */
  onEdit: (contract?: ContractView) => void;
}

/** Tab Hợp đồng: trạng thái tính từ ngày (Đang đàm phán / Hiệu lực / Sắp hết hạn ≤30 ngày / Hết hạn). */
export function ContractsTab({ profile, sheets, canEdit, canSheets, onEdit }: ContractsTabProps) {
  const { supplier, contracts } = profile;
  const sheetCount = useMemo(() => {
    const m = new Map<string, number>();
    sheets.forEach((s) => m.set(s.sheet.contractId, (m.get(s.sheet.contractId) ?? 0) + 1));
    return m;
  }, [sheets]);

  const columns = useMemo<ColumnDef<ContractView, unknown>[]>(
    () => [
      {
        id: 'code',
        header: 'Số HĐ',
        accessorFn: (c) => c.code,
        cell: ({ getValue }) => <span className="font-mono text-mono text-ink">{getValue<string>()}</span>,
      },
      { id: 'kind', header: 'Loại', accessorFn: (c) => CONTRACT_KIND_LABELS[c.kind] },
      {
        id: 'validity',
        header: 'Hiệu lực',
        accessorFn: (c) => c.validFrom,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatDate(row.original.validFrom)} – {formatDate(row.original.validTo)}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        accessorFn: (c) => c.daysLeft,
        cell: ({ row }) => (
          <StatusBadge
            entity="contract"
            status={row.original.status}
            suffix={contractBadgeSuffix(row.original)}
          />
        ),
      },
      {
        id: 'file',
        header: 'File scan',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.file ? (
            <span className="inline-flex items-center gap-1.5 text-ink-2">
              <FileText aria-hidden className="size-3.5 text-ink-3" />
              {row.original.file.name} · {row.original.file.pages} trang
            </span>
          ) : (
            <span className="text-ink-3">Chưa có file</span>
          ),
      },
      {
        id: 'sheets',
        header: 'Bảng giá',
        meta: { align: 'right' },
        accessorFn: (c) => sheetCount.get(c.id) ?? 0,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()}</span>,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        enableSorting: false,
        meta: { align: 'right' },
        cell: ({ row }) => (
          <span className="inline-flex justify-end gap-2">
            {canSheets && contractSelectable(row.original.status) && (
              <Button asChild variant="outline" size="sm">
                <Link to={`/price-sheets/new?supplierId=${supplier.id}&contractId=${row.original.id}`}>
                  Tạo bảng giá
                </Link>
              </Button>
            )}
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => onEdit(row.original)}>
                Sửa
              </Button>
            )}
          </span>
        ),
      },
    ],
    [sheetCount, canSheets, canEdit, supplier.id, onEdit],
  );

  const add = () => onEdit();
  return (
    <section aria-labelledby="contracts-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="contracts-title" className="font-serif text-section text-ink">
            Hợp đồng giá
          </h2>
          <p className="text-caption text-ink-3">
            Mỗi bảng giá thuộc đúng một HĐ · HĐ còn ≤ 30 ngày được gắn "Sắp hết hạn"
          </p>
        </div>
        {canEdit && (
          <Button onClick={add}>
            <Plus aria-hidden />
            Thêm HĐ
          </Button>
        )}
      </div>
      <DataTable
        caption={`Hợp đồng giá của ${supplier.name}`}
        columns={columns}
        data={contracts}
        getRowId={(c) => c.id}
        empty={
          <EmptyState
            title="Chưa có hợp đồng"
            description="Ghi HĐ giá (số HĐ, hiệu lực, file scan) làm khung cho bảng giá."
            action={canEdit && <Button onClick={add}>Thêm HĐ</Button>}
          />
        }
      />
    </section>
  );
}
