import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterBar } from '@/components/common/FilterBar';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { today } from '@/lib/clock';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { seasonColumns } from '../components/seasons/season-columns';
import { SeasonSheet } from '../components/seasons/SeasonSheet';
import { SettingsTabs } from '../components/SettingsTabs';
import { useCatalogUsage, useDeleteSeason, useSeasons, useSetSeasonDisabled } from '../hooks/use-catalog';
import type { Season, SeasonType } from '../services/catalog.types';
import { SEASON_TYPE_LABELS } from '../utils/season-utils';

const DEFAULTS = { q: '', type: 'all', expired: '1' };
const DEBOUNCE_MS = 300;

/** S24 — Cấu hình › Mùa: CRUD bằng Sheet; mùa đang dùng không xoá được (Xoá vô hiệu + Tắt mùa). */
export function SeasonsPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const seasons = useSeasons();
  const usage = useCatalogUsage();
  const toggle = useSetSeasonDisabled();
  const remove = useDeleteSeason();
  const { values, setFilter, clear, isFiltered } = useUrlFilters(DEFAULTS);
  const [sheet, setSheet] = useState<{ open: boolean; season?: Season }>({ open: false });
  const [deleting, setDeleting] = useState<Season | null>(null);
  const now = today();
  /** Debounce ô tìm kiếm trước khi lọc (khớp cách làm ở màn Người dùng). */
  const [debouncedQ, setDebouncedQ] = useState(values.q);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(values.q), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [values.q]);

  const rows = useMemo(() => {
    const q = debouncedQ.trim().toLowerCase();
    return seasons.data?.filter(
      (s) =>
        (values.expired === '1' || s.endDate >= now) &&
        (values.type === 'all' || s.type === values.type) &&
        (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)),
    );
  }, [seasons.data, debouncedQ, values.type, values.expired, now]);

  const columns = useMemo(
    () =>
      seasonColumns({
        today: now,
        usage: usage.data?.seasons ?? {},
        canEdit,
        canViewSheets: can('price_sheets.view'),
        onEdit: (season) => setSheet({ open: true, season }),
        onToggle: (s) => toggle.mutate({ id: s.id, disabled: !s.disabled }),
        onDelete: setDeleting,
        onViewSheets: (s) => navigate(`/price-sheets?season=${s.id}`),
      }),
    [now, usage.data, canEdit, can, toggle, navigate],
  );

  const addButton = canEdit && (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm mùa
    </Button>
  );
  const total = seasons.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Mùa, phân khúc thị trường và hạng sao dùng chung cho bảng giá và báo giá${canEdit ? '' : ' · chỉ xem'}`}
        actions={addButton}
      />
      <SettingsTabs />
      <div className="rounded-xl border border-rule bg-sheet p-3 shadow-card">
        <FilterBar
          search={values.q}
          onSearchChange={(v) => setFilter('q', v)}
          searchPlaceholder="Tìm mùa theo tên, mã…"
          isFiltered={isFiltered}
          onClear={clear}
        >
          <Select value={values.type} onValueChange={(v) => setFilter('type', v)}>
            <SelectTrigger className="w-44" aria-label="Loại mùa">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Loại: Tất cả</SelectItem>
              {(Object.keys(SEASON_TYPE_LABELS) as SeasonType[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {SEASON_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="ml-auto flex items-center gap-2">
            <Switch
              id="show-expired"
              checked={values.expired === '1'}
              onCheckedChange={(on) => setFilter('expired', on ? '1' : '0')}
            />
            <label htmlFor="show-expired" className="text-table text-ink-2">
              Hiện mùa hết hiệu lực
            </label>
          </div>
        </FilterBar>
      </div>
      {seasons.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được danh sách mùa"
          detail={seasons.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void seasons.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={seasons.isLoading}
          getRowId={(s) => s.id}
          onRowClick={canEdit ? (season) => setSheet({ open: true, season }) : undefined}
          caption="Danh sách mùa"
          empty={
            total === 0 ? (
              <EmptyState
                title="Chưa có mùa nào."
                description={canEdit ? 'Thêm mùa đầu tiên để nhập bảng giá.' : undefined}
                action={addButton || undefined}
              />
            ) : (
              <EmptyState
                title="Không có kết quả với bộ lọc này"
                action={
                  <Button variant="outline" onClick={clear}>
                    Xoá lọc
                  </Button>
                }
              />
            )
          }
        />
      )}
      {canEdit && (
        <SeasonSheet
          open={sheet.open}
          season={sheet.season}
          seasons={seasons.data ?? []}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá mùa ${deleting?.name ?? ''}?`}
        description="Mùa chưa có bảng giá nào. Xoá xong không khôi phục được."
        confirmLabel="Xoá mùa"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
