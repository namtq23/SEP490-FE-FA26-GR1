import { FilterBar, useFilterBarSearch } from '@/components/common/FilterBar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMemo, useState } from 'react';
import { DEPARTMENT_LABELS, ROLE_LABELS, ROLE_ORDER } from '@/lib/labels';
import type { Department } from '@/types/common';
import { USER_STATUS_LABELS, type UserStatus } from '../../services/user.types';
import type { UserFilterValues } from './user-filter-defaults';

interface UserFiltersProps {
  values: UserFilterValues;
  onChange: (key: keyof UserFilterValues, value: string) => void;
  isFiltered: boolean;
  onClear: () => void;
}

/** Dropdown có ô tìm kiếm bên trong (textfield in dropdown) — tuân thủ quy ước UI #2. */
function SearchableFilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  const [search, setSearch] = useState('');
  const filteredOptions = useMemo(
    () => options.filter(([, l]) => l.toLowerCase().includes(search.toLowerCase())),
    [options, search],
  );

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-48" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="p-0">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Tìm ${label.toLowerCase()}…`}
          className="w-full border-b px-2 py-1.5 text-sm"
          aria-label={`Tìm ${label}`}
          onMouseDown={(e) => e.stopPropagation()}
        />
        <SelectItem value="all">{label}: Tất cả</SelectItem>
        {filteredOptions.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Lọc người dùng: tên/mã NV/email · bộ phận · vai trò · trạng thái (ghi lên URL). */
export function UserFilters({ values, onChange, isFiltered, onClear }: UserFiltersProps) {
  const [q, setQ] = useFilterBarSearch(values.q, (next) => onChange('q', next));
  return (
    <FilterBar
      search={q}
      onSearchChange={setQ}
      searchPlaceholder="Tìm theo tên, mã NV, email…"
      isFiltered={isFiltered}
      onClear={onClear}
    >
      <SearchableFilterSelect
        label="Bộ phận"
        value={values.dept}
        onChange={(v) => onChange('dept', v)}
        options={(Object.keys(DEPARTMENT_LABELS) as Department[]).map((d): [string, string] => [
          d,
          DEPARTMENT_LABELS[d],
        ])}
      />
      <SearchableFilterSelect
        label="Vai trò"
        value={values.role}
        onChange={(v) => onChange('role', v)}
        options={ROLE_ORDER.map((r) => [r, ROLE_LABELS[r]])}
      />
      <SearchableFilterSelect
        label="Trạng thái"
        value={values.status}
        onChange={(v) => onChange('status', v)}
        options={(Object.keys(USER_STATUS_LABELS) as UserStatus[]).map((s) => [s, USER_STATUS_LABELS[s]])}
      />
    </FilterBar>
  );
}
