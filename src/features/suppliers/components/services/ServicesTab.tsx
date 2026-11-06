import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { useSaveServiceItem } from '../../hooks/use-suppliers';
import type { ServiceItem, ServiceItemInput } from '../../services/service-item.types';
import type { SupplierProfile } from '../../services/supplier-view.types';
import { SERVICE_SECTION } from './service-labels';
import { serviceColumns } from './service-columns';
import { ServiceItemSheet } from './ServiceItemSheet';
import { RouteDetailSheet } from './RouteDetailSheet';

/** Tab Dịch vụ (S08): bảng theo loại + "Thêm …" mở Sheet; menu ⋯ Sửa / Ngưng dịch vụ. */
export function ServicesTab({ profile, canEdit }: { profile: SupplierProfile; canEdit: boolean }) {
  const { supplier, items } = profile;
  const labels = SERVICE_SECTION[supplier.type];
  const [editing, setEditing] = useState<{ open: boolean; item?: ServiceItem }>({ open: false });
  const [viewingRoute, setViewingRoute] = useState<{ open: boolean; routeId?: string; routeName?: string }>({
    open: false,
  });
  const { mutate: save } = useSaveServiceItem();
  const columns = useMemo(
    () =>
      serviceColumns(
        supplier.type,
        labels.title,
        profile.itemSeasons,
        canEdit
          ? {
              onEdit: (item) => setEditing({ open: true, item }),
              onToggleActive: (item) => {
                const { id, ...input }: { id: string } & ServiceItemInput = item;
                save({ id, input: { ...input, active: !item.active } });
              },
              onViewDetail:
                supplier.type === 'vehicle'
                  ? (item) => setViewingRoute({ open: true, routeId: item.id, routeName: item.name })
                  : undefined,
            }
          : supplier.type === 'vehicle'
            ? {
                onEdit: () => {},
                onToggleActive: () => {},
                onViewDetail: (item) =>
                  setViewingRoute({ open: true, routeId: item.id, routeName: item.name }),
              }
            : null,
      ),
    [supplier.type, labels.title, profile.itemSeasons, canEdit, save],
  );
  const active = items.filter((i) => i.active).length;
  const add = () => setEditing({ open: true });

  return (
    <section aria-labelledby="services-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="services-title" className="font-serif text-section text-ink">
            {labels.title}
          </h2>
          <p className="text-caption text-ink-3">
            {active} {labels.noun} đang dùng
            {items.length > active ? ` · ${items.length - active} đã ngưng` : ''} · mỗi mục là một hàng trong
            ma trận bảng giá
          </p>
        </div>
        {canEdit && (
          <Button onClick={add}>
            <Plus aria-hidden />
            {labels.add}
          </Button>
        )}
      </div>
      <DataTable
        caption={`${labels.title} của ${supplier.name}`}
        columns={columns}
        data={items}
        getRowId={(i) => i.id}
        onRowClick={
          supplier.type === 'vehicle'
            ? (item) => setViewingRoute({ open: true, routeId: item.id, routeName: item.name })
            : canEdit
              ? (item) => setEditing({ open: true, item })
              : undefined
        }
        empty={
          <EmptyState
            title={labels.empty}
            description="Thêm dịch vụ để có hàng trong ma trận nhập giá."
            action={canEdit && <Button onClick={add}>{labels.add}</Button>}
          />
        }
      />
      {canEdit && (
        <ServiceItemSheet
          open={editing.open}
          onOpenChange={(open) => setEditing((s) => ({ ...s, open }))}
          supplierId={supplier.id}
          supplierName={supplier.name}
          type={supplier.type}
          item={editing.item}
          nextSortOrder={Math.max(0, ...items.map((i) => i.sortOrder)) + 1}
        />
      )}
      <RouteDetailSheet
        open={viewingRoute.open}
        onOpenChange={(open) => setViewingRoute((prev) => ({ ...prev, open }))}
        routeId={viewingRoute.routeId}
        routeName={viewingRoute.routeName}
      />
    </section>
  );
}
