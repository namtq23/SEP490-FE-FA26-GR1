import type { ColumnDef } from '@tanstack/react-table';
import { CircleOff, MapPinned, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RowMenu } from '@/components/common/RowMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { SettingsTabs } from '../components/SettingsTabs';
import { AreaManagerDialog } from '../components/visa-exemptions/AreaManagerDialog';
import { VisaExemptionSheet } from '../components/visa-exemptions/VisaExemptionSheet';
import { VisaRequirementsChecker } from '../components/visa-exemptions/VisaRequirementsChecker';
import {
  useDeleteVisaExemption,
  useSetVisaExemptionDisabled,
  useVisaExemptions,
} from '../hooks/use-visa-exemptions';
import { DOCUMENT_TYPE_LABELS, type VisaExemptionItem } from '../services/visa-exemptions.api';

/**
 * Cấu hình › Miễn visa: khu vực khách một quốc tịch được vào không cần visa (vd sổ thông hành từ Trung Quốc).
 * Chỉ để gợi ý khi lập báo giá — báo giá vẫn tự do thêm hoặc bỏ dòng visa.
 */
export function VisaExemptionsPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const exemptions = useVisaExemptions();
  const toggle = useSetVisaExemptionDisabled();
  const remove = useDeleteVisaExemption();
  const [sheet, setSheet] = useState<{ open: boolean; exemption?: VisaExemptionItem }>({ open: false });
  const [deleting, setDeleting] = useState<VisaExemptionItem | null>(null);
  const [managingAreas, setManagingAreas] = useState(false);

  const columns = useMemo<ColumnDef<VisaExemptionItem, unknown>[]>(
    () => [
      {
        accessorKey: 'administrativeAreaName',
        header: 'Khu vực được miễn',
        cell: ({ row }) => <span className="font-semibold text-ink">{row.original.administrativeAreaName}</span>,
      },
      {
        id: 'nationality',
        header: 'Quốc tịch khách',
        accessorFn: (e) => e.nationalityCountryName ?? 'Mọi quốc tịch',
      },
      {
        id: 'document',
        header: 'Giấy tờ',
        accessorFn: (e) => DOCUMENT_TYPE_LABELS[e.documentType],
      },
      {
        id: 'days',
        header: 'Lưu trú tối đa',
        meta: { align: 'right' },
        accessorFn: (e) => e.maxStayDays ?? 0,
        cell: ({ row }) =>
          row.original.maxStayDays ? (
            <span className="num">{row.original.maxStayDays} ngày</span>
          ) : (
            <span className="text-ink-3">—</span>
          ),
      },
      {
        accessorKey: 'note',
        header: 'Ghi chú',
        cell: ({ row }) => <span className="text-ink-2">{row.original.note ?? '—'}</span>,
      },
      {
        id: 'status',
        header: 'Trạng thái',
        cell: ({ row }) =>
          row.original.disabled ? (
            <StatusBadge entity="season" status="disabled" />
          ) : (
            <StatusBadge entity="rule" status="active" />
          ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        meta: { align: 'right', className: 'w-10' },
        cell: ({ row }) => {
          const e = row.original;
          return (
            <RowMenu
              label={`Thao tác cho miễn visa ${e.administrativeAreaName}`}
              items={[
                { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: () => setSheet({ open: true, exemption: e }) },
                {
                  key: 'toggle',
                  label: e.disabled ? 'Áp dụng lại' : 'Ngừng áp dụng',
                  icon: e.disabled ? Power : CircleOff,
                  onSelect: () =>
                    toggle.mutate({
                      id: e.id,
                      disabled: !e.disabled,
                      input: { documentType: e.documentType },
                    }),
                },
                {
                  key: 'delete',
                  label: 'Xoá',
                  icon: Trash2,
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => setDeleting(e),
                },
              ].map((i) => ({ ...i, hidden: !canEdit }))}
            />
          );
        },
      },
    ],
    [canEdit, toggle],
  );

  const addButton = canEdit && (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm khu vực miễn visa
    </Button>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Khu vực khách được vào không cần visa, vd sổ thông hành từ Trung Quốc${canEdit ? '' : ' · chỉ xem'}`}
        actions={
          canEdit && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setManagingAreas(true)}>
                <MapPinned aria-hidden /> Quản lý khu vực
              </Button>
              {addButton}
            </div>
          )
        }
      />
      <SettingsTabs />
      {exemptions.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được danh sách miễn visa"
          detail={exemptions.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void exemptions.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={exemptions.data}
          isLoading={exemptions.isLoading}
          getRowId={(e) => e.id}
          onRowClick={canEdit ? (exemption) => setSheet({ open: true, exemption }) : undefined}
          caption="Danh sách khu vực miễn visa"
          empty={<EmptyState title="Chưa có khu vực miễn visa nào." action={addButton || undefined} />}
        />
      )}
      <VisaRequirementsChecker />
      {canEdit && (
        <VisaExemptionSheet
          open={sheet.open}
          exemption={sheet.exemption}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      {canEdit && <AreaManagerDialog open={managingAreas} onOpenChange={setManagingAreas} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá miễn visa ${deleting?.administrativeAreaName ?? ''}?`}
        description="Khu vực này sẽ được tính là cần visa khi kiểm tra. Xoá xong không khôi phục được."
        confirmLabel="Xoá"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
