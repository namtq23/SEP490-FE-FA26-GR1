import type { ServiceType } from '@/types/common';
import { DatePicker } from '@/components/common/DatePicker';
import { FilterBar, useFilterBarSearch } from '@/components/common/FilterBar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { filterServiceTypes, SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { MarketSegment, Region, StarTier } from '@/features/settings/services/catalog.types';
import { pickable } from '@/features/settings/utils/pickable';
import { ScopeGroup } from '@/features/rules/components/editor/ScopeGroup';

export const ALL = 'all';

export interface RateFilterValues {
  q: string;
  type: string;
  region: string;
  date: string;
  segment: string;
  valid: string;
  /** Hạng sao KS, CSV id (chỉ áp khi type = hotel). ALL = chưa lọc. */
  star: string;
  /** Ngữ cảnh đoàn (UC-K01): số đêm / số khách trả tiền; rỗng = chưa tính giá thực. */
  nights: string;
  pax: string;
}

interface RateFiltersProps {
  values: RateFilterValues;
  allowedTypes?: readonly ServiceType[];
  onChange: (key: keyof RateFilterValues, value: string) => void;
  regions: Region[];
  segments: MarketSegment[];
  starTiers: StarTier[];
  isFiltered: boolean;
  onClear: () => void;
}

/** Thanh lọc Kho giá: loại · khu vực · ngày sử dụng · phân khúc · hạng sao (chỉ KS) · "Chỉ còn hiệu lực". */
export function RateFilters({
  values,
  onChange,
  regions,
  segments,
  starTiers,
  isFiltered,
  onClear,
  allowedTypes = SERVICE_TYPE_ORDER,
}: RateFiltersProps) {
  const starValue = values.star === ALL ? null : values.star.split(',');
  const [q, setQ] = useFilterBarSearch(values.q, (next) => onChange('q', next));
  return (
    <FilterBar
      search={q}
      onSearchChange={setQ}
      searchPlaceholder="Tìm NCC hoặc dịch vụ"
      isFiltered={isFiltered}
      onClear={onClear}
      className="flex-1"
    >
      <Select value={values.type} onValueChange={(v) => onChange('type', v)}>
        <SelectTrigger aria-label="Loại dịch vụ" className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {allowedTypes.length !== 1 && <SelectItem value={ALL}>Loại: Tất cả</SelectItem>}
          {filterServiceTypes(allowedTypes).map((t) => (
            <SelectItem key={t} value={t}>
              Loại: {SERVICE_TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={values.region} onValueChange={(v) => onChange('region', v)}>
        <SelectTrigger aria-label="Khu vực" className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Khu vực: Tất cả</SelectItem>
          {regions.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              Khu vực: {r.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <DatePicker
        value={values.date}
        onChange={(v) => onChange('date', v)}
        prefix="Ngày dùng"
        ariaLabel="Ngày sử dụng"
      />
      <Select value={values.segment} onValueChange={(v) => onChange('segment', v)}>
        <SelectTrigger aria-label="Phân khúc" className="min-w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Phân khúc: Tất cả</SelectItem>
          {pickable(segments, values.segment).map((s) => (
            <SelectItem key={s.id} value={s.id}>
              Phân khúc: {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {values.type === 'hotel' && (
        <ScopeGroup
          label="Hạng sao"
          options={starTiers}
          value={starValue}
          onChange={(v) => onChange('star', v === null ? ALL : v.join(','))}
        />
      )}
      <fieldset className="inline-flex items-center gap-2 text-table text-ink-2">
        <legend className="sr-only">Ngữ cảnh đoàn để tính giá thực</legend>
        <span aria-hidden>Đoàn:</span>
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={60}
          step={1}
          value={values.nights}
          onChange={(e) => onChange('nights', e.target.value)}
          placeholder="Số đêm"
          aria-label="Số đêm (tính giá thực)"
          className="w-24"
        />
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={1000}
          step={1}
          value={values.pax}
          onChange={(e) => onChange('pax', e.target.value)}
          placeholder="Số khách"
          aria-label="Số khách trả tiền (tính giá thực)"
          className="w-28"
        />
      </fieldset>
      <label className="inline-flex items-center gap-2 text-table text-ink-2">
        <Switch checked={values.valid === '1'} onCheckedChange={(on) => onChange('valid', on ? '1' : '0')} />
        Chỉ còn hiệu lực
      </label>
    </FilterBar>
  );
}
