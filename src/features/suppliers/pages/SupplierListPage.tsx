import { Building2, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { PAGE_SIZE_OPTIONS } from '@/components/common/DataTable/page-size';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { isMock } from '@/lib/config';
import { editableServiceTypes } from '@/lib/permissions';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useRegions } from '@/features/settings/hooks/use-catalog';
import { supplierColumns } from '../components/list/supplier-columns';
import { SupplierFilters } from '../components/list/SupplierFilters';
import { SupplierFormSheet } from '../components/SupplierForm/SupplierFormSheet';
import { useSupplierPage } from '../hooks/use-suppliers';
import { SUPPLIER_LIST_DEFAULTS, type SupplierListFilter } from '../utils/supplier-list';

/** Lọc khu vực / trạng thái HĐ cần BE-SUP-01 + BE-CORE-19 — API thật chưa hỗ trợ thì ẩn. */
const ADVANCED_FILTERS = isMock('suppliers');

const toPositive = (value: string | null, fallback: number) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

/**
 * Nhà cung cấp — danh sách (S06): phân trang + tìm (debounce) + lọc phía server,
 * "Thêm nhà cung cấp" theo bộ phận. Trang/số dòng ghi lên URL; đổi bộ lọc → về trang 1.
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
  const page = toPositive(params.get('page'), 1);
  const sizeParam = toPositive(params.get('size'), PAGE_SIZE_OPTIONS[0]);
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(sizeParam)
    ? sizeParam
    : PAGE_SIZE_OPTIONS[0];

  const suppliers = useSupplierPage({
    page,
    pageSize,
    search: search || undefined,
    type: filter.type === 'all' ? undefined : filter.type,
    regionId: filter.region === 'all' ? undefined : filter.region,
    contractStatus: filter.contract === 'all' ? undefined : filter.contract,
  });

  const setPage = (nextPage: number, nextSize: number) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage > 1) next.set('page', String(nextPage));
        else next.delete('page');
        if (nextSize !== PAGE_SIZE_OPTIONS[0]) next.set('size', String(nextSize));
        else next.delete('size');
        return next;
      },
      { replace: true },
    );

  const scoped = useMemo(() => (user ? editableServiceTypes(user) : []), [user]);
  const canAdd = can('suppliers.edit') && (scoped === null || scoped.length > 0);
  const rows = suppliers.data?.data;
  const codes = useMemo(() => (rows ?? []).map((r) => r.supplier.code), [rows]);
  const total = suppliers.data?.meta.total ?? 0;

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
      <DataTable
        caption="Danh sách nhà cung cấp"
        density="comfort"
        toolbar={
          <SupplierFilters
            values={filter}
            regions={regions.data ?? []}
            onChange={setFilter}
            isFiltered={isFiltered}
            onClear={clear}
            advanced={ADVANCED_FILTERS}
          />
        }
        columns={supplierColumns}
        data={rows}
        isLoading={suppliers.isLoading}
        getRowId={(r) => r.supplier.id}
        onRowClick={(r) => navigate(`/suppliers/${r.supplier.id}`)}
        serverPagination={{ page, pageSize, total, onChange: setPage }}
        empty={
          !isFiltered ? (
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
