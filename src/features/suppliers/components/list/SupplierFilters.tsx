import { FilterBar } from '@/components/common/FilterBar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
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

/** FilterBar danh sách NCC (S06): tìm · 5 loại dịch vụ · khu vực · trạng thái HĐ · Xoá lọc. */
export function SupplierFilters({
  values,
  regions,
  onChange,
  isFiltered,
  onClear,
  advanced = true,
}: SupplierFiltersProps) {
  return (
    <FilterBar
      search={values.q}
      onSearchChange={(v) => onChange('q', v)}
      searchPlaceholder={advanced ? 'Tìm theo tên NCC, mã, mã HĐ' : 'Tìm theo tên NCC, mã, tên tiếng Trung'}
      isFiltered={isFiltered}
      onClear={onClear}
      className="rounded-xl border border-rule bg-sheet p-3 shadow-card"
    >
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={values.type}
        onValueChange={(v) => onChange('type', v || 'all')}
        aria-label="Loại dịch vụ"
      >
        <ToggleGroupItem value="all">Tất cả loại</ToggleGroupItem>
        {SERVICE_TYPE_ORDER.map((t) => (
          <ToggleGroupItem key={t} value={t}>
            {SERVICE_TYPE_LABELS[t]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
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
