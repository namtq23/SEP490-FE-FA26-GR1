import { FileSpreadsheet, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterBar } from '@/components/common/FilterBar';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEPARTMENT_LABELS, SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import { editableServiceTypes } from '@/lib/permissions';
import type { ServiceType } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isVisaTransport } from '@/features/group-operations/role-access';
import { TransportPricingWorkspace } from '@/features/transport-pricing/TransportPricingWorkspace';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { pickable } from '@/features/settings/utils/pickable';
import { priceSheetColumns } from '../components/PriceSheetList/columns';
import { StatusTabs } from '../components/PriceSheetList/StatusTabs';
import { useDirectPriceSheets, usePriceSheets } from '../hooks/use-price-sheets';
import type { PriceSheetStatus } from '../services/price-sheet.types';
import { countByStatus, filterSheetRows } from '../utils/sheet-list';

const ALL = 'all';

/** Bảng giá — danh sách (S10): tab trạng thái có đếm, lọc mùa/loại, tiến độ x/y, "Tạo bảng giá". */
export function PriceSheetListPage() {
  const { user } = usePermissions();
  return isVisaTransport(user) ? (
    <TransportPricingWorkspace section="sheets">
      <PriceSheetListContent transportOnly />
    </TransportPricingWorkspace>
  ) : (
    <PriceSheetListContent />
  );
}
function PriceSheetListContent({ transportOnly = false }: { transportOnly?: boolean }) {
  const navigate = useNavigate();
  const { user, can } = usePermissions();
  const scoped = transportOnly ? (['vehicle'] as ServiceType[]) : user ? editableServiceTypes(user) : null;
  // Mặc định lọc theo bộ phận của người dùng khi bộ phận chỉ có một loại (vd Lan → Khách sạn).
  const scopedKey = scoped?.join(',') ?? '';
  const defaults = useMemo(
    () => ({ q: '', season: ALL, type: scopedKey && !scopedKey.includes(',') ? scopedKey : ALL, status: '' }),
    [scopedKey],
  );
  const { values, setFilter, clear, isFiltered } = useUrlFilters(defaults);
  const sheets = usePriceSheets();
  const direct = useDirectPriceSheets(!transportOnly);
  const seasons = useSeasons();
  // Cảnh điểm dùng giá vé trực tiếp nên bảng HĐ/mùa thử cũ của cảnh điểm chỉ giữ trong DB. Giá nhập trực tiếp
  // (visa, cảnh điểm) hiện thành dòng "Đã duyệt" cùng danh sách.
  const contractSheets = useMemo(
    () => [
      ...(sheets.data ?? []).filter((r) =>
        transportOnly ? r.sheet.serviceType === 'vehicle' : r.sheet.serviceType !== 'attraction',
      ),
      ...(transportOnly ? [] : (direct.data ?? [])),
    ],
    [sheets.data, direct.data, transportOnly],
  );
  const base = useMemo(
    () =>
      filterSheetRows(contractSheets, {
        q: values.q,
        season: values.season === ALL ? '' : values.season,
        type: transportOnly ? 'vehicle' : values.type === ALL ? '' : (values.type as ServiceType),
      }),
    [contractSheets, values.q, values.season, values.type, transportOnly],
  );
  const rows = values.status ? base.filter((r) => r.sheet.status === values.status) : base;
  const counts = countByStatus(base);
  const canCreate = can('price_sheets.edit');
  const dept = user?.department && scoped ? DEPARTMENT_LABELS[user.department] : null;

  return (
    <div className="flex flex-col gap-4">
      {!transportOnly && (
        <PageHeader
          title="Bảng giá"
          description={`Giá visa và vé cảnh điểm nhập trực tiếp (tính là đã duyệt); các dịch vụ khác theo hợp đồng và mùa — ${dept ? `bộ phận ${dept}` : 'toàn công ty'}`}
          actions={
            canCreate && (
              <Button asChild>
                <Link to="/price-sheets/new">
                  <Plus aria-hidden />
                  Tạo bảng giá
                </Link>
              </Button>
            )
          }
        />
      )}
      <StatusTabs
        value={values.status as PriceSheetStatus | ''}
        counts={counts}
        onChange={(s) => setFilter('status', s)}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterBar
          search={values.q}
          onSearchChange={(v) => setFilter('q', v)}
          searchPlaceholder="Tìm nhà cung cấp hoặc mã HĐ"
          isFiltered={isFiltered}
          onClear={clear}
          className="flex-1"
        >
          <Select value={values.season} onValueChange={(v) => setFilter('season', v)}>
            <SelectTrigger aria-label="Mùa" className="min-w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mùa: Tất cả</SelectItem>
              {pickable(seasons.data, values.season).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  Mùa: {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={values.type} onValueChange={(v) => setFilter('type', v)}>
            <SelectTrigger aria-label="Loại dịch vụ" className="min-w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Loại: Tất cả</SelectItem>
              {(transportOnly ? (['vehicle'] as ServiceType[]) : SERVICE_TYPE_ORDER).map((t) => (
                <SelectItem key={t} value={t}>
                  Loại: {SERVICE_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterBar>
        <span className="text-caption text-ink-3">{rows.length} bảng giá</span>
      </div>
      {(sheets.isError || (!transportOnly && direct.isError)) && (
        <Banner variant="danger" title="Chưa tải được danh sách bảng giá — Thử lại" />
      )}
      <DataTable
        caption="Danh sách bảng giá"
        columns={priceSheetColumns}
        data={rows}
        isLoading={sheets.isLoading || direct.isLoading}
        getRowId={(r) => r.sheet.id}
        onRowClick={(r) => navigate(r.href ?? `/price-sheets/${r.sheet.id}`)}
        empty={
          contractSheets.length === 0 && !isFiltered ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="Chưa có bảng giá nào."
              description="Chọn nhà cung cấp để nhập giá vé cảnh điểm trực tiếp hoặc tạo bảng giá dịch vụ từ hợp đồng."
              action={
                canCreate && (
                  <Button asChild>
                    <Link to="/price-sheets/new">Tạo bảng giá</Link>
                  </Button>
                )
              }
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
    </div>
  );
}
