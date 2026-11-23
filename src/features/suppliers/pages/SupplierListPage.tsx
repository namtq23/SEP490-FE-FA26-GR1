import { Building2, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { isMock } from '@/lib/config';
import { editableServiceTypes } from '@/lib/permissions';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useRegions } from '@/features/settings/hooks/use-catalog';
import { GroupedSupplierTable } from '../components/list/GroupedSupplierTable';
import { supplierColumns } from '../components/list/supplier-columns';
import { SupplierViewControls } from '../components/list/SupplierViewControls';
import type { SupplierSummary } from '../services/supplier-view.types';
import { parseSort, parseView, sortSuppliers, storeView, storedView } from '../utils/supplier-list-view';
import { SupplierFilters } from '../components/list/SupplierFilters';
import { SupplierFormSheet } from '../components/SupplierForm/SupplierFormSheet';
import { useSupplierPage } from '../hooks/use-suppliers';
import { SUPPLIER_LIST_DEFAULTS, type SupplierListFilter } from '../utils/supplier-list';

/** Lọc khu vực / trạng thái HĐ cần BE-SUP-01 + BE-CORE-19 — API thật chưa hỗ trợ thì ẩn. */
const ADVANCED_FILTERS = isMock('suppliers');

/** BE giới hạn 100 NCC/trang — công ty nhỏ (vài chục NCC) nên tải một lần rồi sắp xếp/gộp nhóm ở FE. */
const FETCH_LIMIT = 100;

/**
 * Nhà cung cấp — danh sách (S06): tìm (debounce) + lọc phía server, sắp xếp + gộp theo loại dịch vụ ở FE.
 * Mặc định xem gộp "Nhà cung cấp Lưu trú / Cảnh điểm…"; lọc đúng một loại thì về danh sách phẳng.
 * Cách xem + sắp xếp ghi lên URL (không tính là "đang lọc").
 */
export function SupplierListPage() {
  const navigate = useNavigate();
  const { user, can } = usePermissions();
  const [adding, setAdding] = useState(false);
  const regions = useRegions();
  const { values, setFilter, clear, isFiltered } =
    useUrlFilters<Record<keyof SupplierListFilter, string>>(SUPPLIER_LIST_DEFAULTS);
  const filter = values as SupplierListFilter;
  const search = useDebouncedValue(filter.q.trim());

  const [params, setParams] = useSearchParams();
  // URL (?view=) trước, rồi cách xem lần trước; chưa từng chọn → Theo loại.
  const view = parseView(params.get('view') ?? storedView());
  const sort = parseSort(params.get('sort'));
  const setParam = (key: string, value: string, fallback: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === fallback) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const suppliers = useSupplierPage({
    page: 1,
    pageSize: FETCH_LIMIT,
    search: search || undefined,
    type: filter.type === 'all' ? undefined : filter.type,
    regionId: filter.region === 'all' ? undefined : filter.region,
    contractStatus: filter.contract === 'all' ? undefined : filter.contract,
    status: !filter.status || filter.status === 'all' ? undefined : filter.status,
  });

  const scoped = useMemo(() => (user ? editableServiceTypes(user) : []), [user]);
  const canAdd = can('suppliers.edit') && (scoped === null || scoped.length > 0);
  const data = suppliers.data?.data;
  const rows = useMemo(() => (data ? sortSuppliers(data, sort) : undefined), [data, sort]);
  const codes = useMemo(() => (data ?? []).map((r) => r.supplier.code), [data]);
  const total = suppliers.data?.meta.total ?? 0;
  const grouped = view === 'group' && filter.type === 'all';

  const filters = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <SupplierFilters
          values={filter}
          regions={regions.data ?? []}
          onChange={setFilter}
          isFiltered={isFiltered}
          onClear={clear}
          advanced={ADVANCED_FILTERS}
        />
      </div>
      <SupplierViewControls
        view={view}
        onViewChange={(v) => {
          storeView(v);
          setParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.set('view', v);
              return next;
            },
            { replace: true },
          );
        }}
        sort={sort}
        onSortChange={(v) => setParam('sort', v, 'name')}
        groupDisabled={filter.type !== 'all'}
      />
    </div>
  );
  const empty = !isFiltered ? (
    <EmptyState
      icon={Building2}
      title="Chưa có nhà cung cấp nào."
      description="Thêm nhà cung cấp đầu tiên rồi ghi hợp đồng giá và dịch vụ."
      action={canAdd && <Button onClick={() => setAdding(true)}>Thêm nhà cung cấp</Button>}
    />
  ) : (
    <EmptyState
      title="Không có kết quả với bộ lọc này"
      description="Thử bỏ bớt điều kiện lọc hoặc tìm theo mã NCC."
      action={
        <Button variant="outline" onClick={clear}>
          Xoá lọc
        </Button>
      }
    />
  );
  const open = (r: SupplierSummary) => navigate(`/suppliers/${r.supplier.id}`);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Nhà cung cấp"
        description={
          suppliers.data
            ? `${total} nhà cung cấp${isFiltered ? ' khớp bộ lọc' : ''}`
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
      {grouped && !suppliers.isLoading && rows && rows.length > 0 ? (
        <GroupedSupplierTable rows={rows} onRowClick={open} toolbar={filters} />
      ) : (
        <DataTable
          caption="Danh sách nhà cung cấp"
          density="comfort"
          toolbar={filters}
          columns={supplierColumns}
          data={rows}
          isLoading={suppliers.isLoading}
          getRowId={(r) => r.supplier.id}
          onRowClick={open}
          empty={empty}
        />
      )}
      {total > FETCH_LIMIT && (
        <p className="text-caption text-ink-3">
          Đang hiện {FETCH_LIMIT}/{total} nhà cung cấp — tìm hoặc lọc để thu hẹp.
        </p>
      )}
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
