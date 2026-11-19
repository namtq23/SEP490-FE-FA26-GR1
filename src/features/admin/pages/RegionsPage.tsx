import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { AdminTabs } from '../components/AdminTabs';
import { countryColumns } from '../components/countries/country-columns';
import { CountrySheet } from '../components/countries/CountrySheet';
import { useCountryPage, useDeleteCountry } from '../hooks/use-countries';
import type { Country } from '../services/country.types';

const PAGE_SIZE = 25;

/** Quản trị › Khu vực: quốc gia NCC được chọn làm khu vực. Thêm từ danh sách chuẩn, không gõ tay mã. */
export function RegionsPage() {
  const { can } = usePermissions();
  const canEdit = can('admin.edit');
  const [q, setQ] = useState('');
  const search = useDebouncedValue(q.trim());
  const [pageIndex, setPageIndex] = useState(0);
  const [sheet, setSheet] = useState<{ open: boolean; country?: Country }>({ open: false });
  const [toDelete, setToDelete] = useState<Country | null>(null);
  const remove = useDeleteCountry();
  const countries = useCountryPage({ search: search || undefined, page: pageIndex + 1, pageSize: PAGE_SIZE });

  const columns = useMemo(
    () =>
      countryColumns({
        canEdit,
        onRename: (country) => setSheet({ open: true, country }),
        onDelete: setToDelete,
      }),
    [canEdit],
  );
  const total = countries.data?.meta.total ?? 0;
  const addButton = canEdit ? (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm khu vực
    </Button>
  ) : undefined;

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Quản trị"
        description={countries.data ? `Khu vực · ${total} quốc gia` : 'Khu vực'}
        actions={addButton}
      />
      <AdminTabs />
      <div className="rounded-xl border border-rule bg-sheet p-3 shadow-card">
        <Input
          aria-label="Tìm khu vực"
          placeholder="Tìm theo mã, tên tiếng Việt hoặc tiếng Anh"
          value={q}
          className="max-w-sm"
          onChange={(e) => {
            setQ(e.target.value);
            setPageIndex(0);
          }}
        />
      </div>
      {countries.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được danh mục khu vực"
          detail={countries.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void countries.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={countries.data?.data ?? []}
          totalCount={total}
          pageIndex={pageIndex}
          onPageChange={setPageIndex}
          pageSize={PAGE_SIZE}
          isLoading={countries.isLoading}
          getRowId={(c) => c.id}
          onRowClick={canEdit ? (country) => setSheet({ open: true, country }) : undefined}
          caption="Danh mục khu vực"
          empty={
            <EmptyState
              title={search ? 'Không có khu vực khớp từ khoá' : 'Chưa có khu vực nào.'}
              action={search ? undefined : addButton}
            />
          }
        />
      )}
      <CountrySheet
        open={sheet.open}
        country={sheet.country}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={toDelete ? `Xoá khu vực ${toDelete.name}?` : ''}
        description="Nhà cung cấp sẽ không chọn được khu vực này nữa. Thêm lại được từ danh sách quốc gia."
        confirmLabel="Xoá"
        destructive
        pending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </div>
  );
}
