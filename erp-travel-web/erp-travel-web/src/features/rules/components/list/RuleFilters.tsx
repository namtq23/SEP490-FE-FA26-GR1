import { FilterBar } from '@/components/common/FilterBar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RULE_KIND_LABELS, RULE_KINDS } from '../../services/rule.types';
import type { RuleFilterValues } from './rule-filter';

interface RuleFiltersProps {
  values: RuleFilterValues;
  onChange: (key: keyof RuleFilterValues, value: string) => void;
  isFiltered: boolean;
  onClear: () => void;
  withExpired?: boolean;
}

/** Lọc quy tắc: tên/mã · loại · trạng thái (ghi lên URL). */
export function RuleFilters({ values, onChange, isFiltered, onClear, withExpired }: RuleFiltersProps) {
  return (
    <FilterBar
      search={values.q}
      onSearchChange={(v) => onChange('q', v)}
      searchPlaceholder="Tìm theo tên, mã…"
      isFiltered={isFiltered}
      onClear={onClear}
    >
      <Select value={values.kind} onValueChange={(v) => onChange('kind', v)}>
        <SelectTrigger className="w-44" aria-label="Loại quy tắc">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Loại: Tất cả</SelectItem>
          {RULE_KINDS.map((k) => (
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
