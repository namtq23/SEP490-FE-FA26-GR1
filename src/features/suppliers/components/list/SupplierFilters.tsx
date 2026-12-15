import { FilterBar, useFilterBarSearch } from '@/components/common/FilterBar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { filterServiceTypes, SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { Region } from '@/features/settings/services/catalog.types';
import { CONTRACT_STATUS_LABELS } from '../../utils/contract-status';
import type { SupplierListFilter } from '../../utils/supplier-list';

interface SupplierFiltersProps {
  values: SupplierListFilter;
  regions: Region[];
  onChange: (key: keyof SupplierListFilter, value: string) => void;
  isFiltered: boolean;
  onClear: () => void;
  /** Hiện lọc khu vực + trạng thái HĐ (API thật chưa hỗ trợ — chờ BE-SUP-01/BE-CORE-19). */
  advanced?: boolean;
}

const CONTRACT_OPTIONS = ['active', 'expiring', 'negotiating', 'expired'] as const;

/** FilterBar danh sách NCC (S06): tìm · 5 loại dịch vụ · đang dùng / ngừng · khu vực · trạng thái HĐ · Xoá lọc. */
export function SupplierFilters({
  values,
  regions,
  onChange,
  isFiltered,
  onClear,
  advanced = true,
}: SupplierFiltersProps) {
  const [q, setQ] = useFilterBarSearch(values.q, (next) => onChange('q', next));
  return (
    <FilterBar
      search={q}
      onSearchChange={setQ}
      searchPlaceholder={advanced ? 'Tìm theo tên NCC, mã, mã HĐ' : 'Tìm theo tên NCC, mã'}
      isFiltered={isFiltered}
      onClear={onClear}
    >
      <Select value={values.type} onValueChange={(v) => onChange('type', v)}>
        <SelectTrigger aria-label="Loại dịch vụ" size="sm" className="min-w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Loại: Tất cả</SelectItem>
          {filterServiceTypes().map((t) => (
            <SelectItem key={t} value={t}>
              Loại: {SERVICE_TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={values.status ?? 'all'} onValueChange={(v) => onChange('status', v)}>
        <SelectTrigger aria-label="Trạng thái nhà cung cấp" size="sm" className="min-w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Trạng thái: Tất cả</SelectItem>
          <SelectItem value="active">Trạng thái: Đang dùng</SelectItem>
          <SelectItem value="inactive">Trạng thái: Ngừng</SelectItem>
        </SelectContent>
      </Select>
      <Select value={values.rating ?? 'all'} onValueChange={(v) => onChange('rating', v)}>
        <SelectTrigger aria-label="Điểm đánh giá" size="sm" className="min-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Đánh giá: Tất cả</SelectItem>
          <SelectItem value="recommended">Khuyến nghị (≥ 4)</SelectItem>
          <SelectItem value="conditional">Có điều kiện (3–3,99)</SelectItem>
          <SelectItem value="not_recommended">Không khuyến nghị (&lt; 3)</SelectItem>
          <SelectItem value="none">Chưa đánh giá</SelectItem>
        </SelectContent>
      </Select>
      {advanced && (
        <>
          <Select value={values.region} onValueChange={(v) => onChange('region', v)}>
            <SelectTrigger aria-label="Khu vực" size="sm" className="min-w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Khu vực: Tất cả</SelectItem>
              {regions.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  Khu vực: {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={values.contract} onValueChange={(v) => onChange('contract', v)}>
            <SelectTrigger aria-label="Trạng thái HĐ" size="sm" className="min-w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Trạng thái HĐ: Tất cả</SelectItem>
              {CONTRACT_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  Trạng thái HĐ: {CONTRACT_STATUS_LABELS[s]}
                </SelectItem>
              ))}
              <SelectItem value="none">Trạng thái HĐ: Chưa có HĐ</SelectItem>
            </SelectContent>
          </Select>
        </>
      )}
    </FilterBar>
  );
}
