import type { ColumnDef } from '@tanstack/react-table';
import { Bus, Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RowMenu } from '@/components/common/RowMenu';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useVehicleTypes } from '@/features/suppliers/hooks/use-transport';
import type { VehicleType } from '@/features/suppliers/services/transport.api';
import { SettingsTabs } from '../components/SettingsTabs';
import { VehicleTypeSheet } from '../components/vehicle-types/VehicleTypeSheet';

export function VehicleTypesPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit') || can('suppliers.edit');
  const vehicleTypes = useVehicleTypes();
  const [sheet, setSheet] = useState<{ open: boolean; item?: VehicleType }>({ open: false });

  const columns = useMemo<ColumnDef<VehicleType, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'ID',
        cell: ({ row }) => <span className="font-mono text-mono text-ink-3">#{row.original.id}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Tên loại xe',
        cell: ({ row }) => (
          <span className="font-semibold text-ink flex items-center gap-2">
            <Bus className="h-4 w-4 text-primary-ink" />
            {row.original.name}
          </span>
        ),
      },
      {
        accessorKey: 'seatCapacity',
        header: 'Số chỗ ngồi',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium text-ink">
            {row.original.seatCapacity} chỗ
          </span>
        ),
      },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: () => <span className="sr-only">Thao tác</span>,
              meta: { align: 'right' as const, className: 'w-10' },
              cell: ({ row }: { row: { original: VehicleType } }) => {
                const item = row.original;
                return (
                  <RowMenu
                    label={`Thao tác cho loại xe ${item.name}`}
                    items={[
                      {
                        key: 'edit',
                        label: 'Sửa',
                        icon: Pencil,
                        onSelect: () => setSheet({ open: true, item }),
                      },
                    ]}
                  />
                );
              },
            },
          ]
        : []),
    ],
    [canEdit],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Cấu hình hệ thống"
        description="Danh mục nền dùng chung cho nghiệp vụ báo giá và điều hành."
        actions={
          canEdit && (
            <Button onClick={() => setSheet({ open: true })}>
              <Plus aria-hidden />
              Thêm loại xe
            </Button>
          )
        }
      />
      <SettingsTabs />
      {vehicleTypes.error && (
        <Banner
          variant="danger"
          title="Không thể tải danh sách loại xe."
          detail="Vui lòng thử lại sau."
        />
      )}
      <DataTable
        caption="Danh mục loại xe vận chuyển"
        columns={columns}
        data={vehicleTypes.data ?? []}
        getRowId={(r) => String(r.id)}
        onRowClick={canEdit ? (item) => setSheet({ open: true, item }) : undefined}
        empty={
          <EmptyState
            title="Chưa có loại xe nào"
            description="Thêm loại xe để gán sức chứa và định giá tuyến vận chuyển."
            action={
              canEdit && (
                <Button onClick={() => setSheet({ open: true })}>
                  <Plus aria-hidden />
                  Thêm loại xe
                </Button>
              )
            }
          />
        }
      />
      <VehicleTypeSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((prev) => ({ ...prev, open }))}
        vehicleType={sheet.item}
      />
    </div>
  );
}
