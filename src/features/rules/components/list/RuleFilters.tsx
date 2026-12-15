import { FilterBar, useFilterBarSearch } from '@/components/common/FilterBar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import { RULE_KIND_LABELS, RULE_KINDS, RULE_SERVICE_TYPES, type RuleKind } from '../../services/rule.types';
import type { RuleFilterValues } from './rule-filter';

interface RuleFiltersProps {
  values: RuleFilterValues;
  onChange: (key: keyof RuleFilterValues, value: string) => void;
  isFiltered: boolean;
  onClear: () => void;
  withExpired?: boolean;
  /** Loại quy tắc trong bộ lọc; mặc định đủ 5 loại (ngoại lệ không có Markup). */
  kinds?: readonly RuleKind[];
}

/** Lọc quy tắc: tên/mã · loại dịch vụ · loại quy tắc · trạng thái (ghi lên URL). */
export function RuleFilters({
  values,
  onChange,
  isFiltered,
  onClear,
  withExpired,
  kinds = RULE_KINDS,
}: RuleFiltersProps) {
  const [q, setQ] = useFilterBarSearch(values.q, (next) => onChange('q', next));
  return (
    <FilterBar
      search={q}
      onSearchChange={setQ}
      searchPlaceholder="Tìm theo tên, mã…"
      isFiltered={isFiltered}
      onClear={onClear}
    >
      <Select value={values.type} onValueChange={(v) => onChange('type', v)}>
        <SelectTrigger className="w-44" aria-label="Loại dịch vụ">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Dịch vụ: Tất cả</SelectItem>
          {SERVICE_TYPE_ORDER.filter((t) => RULE_SERVICE_TYPES.includes(t)).map((t) => (
            <SelectItem key={t} value={t}>
              {SERVICE_TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={values.kind} onValueChange={(v) => onChange('kind', v)}>
        <SelectTrigger className="w-44" aria-label="Loại quy tắc">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Loại: Tất cả</SelectItem>
          {kinds.map((k) => (
            <SelectItem key={k} value={k}>
              {RULE_KIND_LABELS[k]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={values.status} onValueChange={(v) => onChange('status', v)}>
        <SelectTrigger className="w-48" aria-label="Trạng thái">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Trạng thái: Tất cả</SelectItem>
          <SelectItem value="active">Đang áp dụng</SelectItem>
          <SelectItem value="paused">Tạm tắt</SelectItem>
          {withExpired && <SelectItem value="expired">Hết hạn</SelectItem>}
        </SelectContent>
      </Select>
    </FilterBar>
  );
}
