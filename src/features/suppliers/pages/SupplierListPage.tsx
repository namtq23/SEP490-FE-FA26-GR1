import { Building2, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { editableServiceTypes } from '@/lib/permissions';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useRegions } from '@/features/settings/hooks/use-catalog';
import { supplierColumns } from '../components/list/supplier-columns';
import { SupplierFilters } from '../components/list/SupplierFilters';
import { SupplierFormSheet } from '../components/SupplierForm/SupplierFormSheet';
import { useSuppliers } from '../hooks/use-suppliers';
import { filterSuppliers, SUPPLIER_LIST_DEFAULTS, type SupplierListFilter } from '../utils/supplier-list';

/** Nhà cung cấp — danh sách (S06): lọc loại / khu vực / trạng thái HĐ, "Thêm nhà cung cấp" theo bộ phận. */
export function SupplierListPage() {
  const navigate = useNavigate();
  const { user, can } = usePermissions();
  const [adding, setAdding] = useState(false);
  const suppliers = useSuppliers();
  const regions = useRegions();
  const { values, setFilter, clear, isFiltered } =
    useUrlFilters<Record<keyof SupplierListFilter, string>>(SUPPLIER_LIST_DEFAULTS);
  const filter = values as SupplierListFilter;
  const rows = useMemo(() => filterSuppliers(suppliers.data ?? [], filter), [suppliers.data, filter]);
  const scoped = useMemo(() => (user ? editableServiceTypes(user) : []), [user]);
  const canAdd = can('suppliers.edit') && (scoped === null || scoped.length > 0);
  const codes = useMemo(() => (suppliers.data ?? []).map((r) => r.supplier.code), [suppliers.data]);
  const total = suppliers.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Nhà cung cấp"
        description={
          suppliers.data
            ? `${total} nhà cung cấp · 5 loại dịch vụ`
            : 'Khách sạn, xe, nhà hàng, vé tham quan, visa'
        }
        actions={
          canAdd && (
            <Button size="lg" onClick={() => setAdding(true)}>
              <Plus aria-hidden />
              Thêm nhà cung cấp
            </Button>
          )
        }
      />
      <SupplierFilters
        values={filter}
        regions={regions.data ?? []}
        onChange={setFilter}
        isFiltered={isFiltered}
        onClear={clear}
      />
      {suppliers.isError && (
        <Banner
          variant="danger"
          title="Chưa tải được danh sách nhà cung cấp"
          action={
            <Button variant="outline" size="sm" onClick={() => suppliers.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      <DataTable
        caption="Danh sách nhà cung cấp"
        columns={supplierColumns}
        data={rows}
        isLoading={suppliers.isLoading}
        getRowId={(r) => r.supplier.id}
        onRowClick={(r) => navigate(`/suppliers/${r.supplier.id}`)}
        empty={
          total === 0 ? (
            <EmptyState
              icon={Building2}
              title="Chưa có nhà cung cấp nào."
              description="Thêm nhà cung cấp đầu tiên rồi ghi hợp đồng giá và dịch vụ."
              action={canAdd && <Button onClick={() => setAdding(true)}>Thêm nhà cung cấp</Button>}
            />
          ) : (
            <EmptyState
              title="Không có kết quả với bộ lọc này"
              description="Thử bỏ bớt điều kiện lọc hoặc tìm theo mã HĐ."
              action={
                <Button variant="outline" onClick={clear}>
                  Xoá lọc
                </Button>
              }
            />
          )
        }
      />
      {canAdd && (
        <SupplierFormSheet
          open={adding}
          onOpenChange={setAdding}
          allowedTypes={scoped}
          existingCodes={codes}
        />
      )}
    </div>
  );
}
