import { DatePicker } from '@/components/common/DatePicker';
import { FilterBar } from '@/components/common/FilterBar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { User } from '../../services/user.types';
import { AUDIT_AREA_LABELS, type AuditArea } from '../../services/audit.types';
import type { AuditFilterValues } from './audit-filter-defaults';
import { SHOW_RESULT } from './AuditTable';

interface AuditFiltersProps {
  values: AuditFilterValues;
  users: User[];
  onChange: (key: keyof AuditFilterValues, value: string) => void;
  isFiltered: boolean;
  onClear: () => void;
}

/** Lọc nhật ký: người · khu vực · thời gian (từ–đến) · kết quả (ghi lên URL). */
export function AuditFilters({ values, users, onChange, isFiltered, onClear }: AuditFiltersProps) {
  return (
    <FilterBar isFiltered={isFiltered} onClear={onClear}>
      <Select value={values.actor} onValueChange={(v) => onChange('actor', v)}>
        <SelectTrigger className="w-52" aria-label="Người">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Người: Tất cả</SelectItem>
          {users.map((u) => (
            <SelectItem key={u.id} value={u.id}>
              {u.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={values.area} onValueChange={(v) => onChange('area', v)}>
        <SelectTrigger className="w-52" aria-label="Khu vực">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Khu vực: Tất cả</SelectItem>
          {(Object.keys(AUDIT_AREA_LABELS) as AuditArea[]).map((a) => (
            <SelectItem key={a} value={a}>
              {AUDIT_AREA_LABELS[a]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center gap-1.5">
        <label htmlFor="audit-from" className="text-table text-ink-3">
          Từ
        </label>
        <DatePicker
          id="audit-from"
          value={values.from}
          max={values.to || undefined}
          onChange={(v) => onChange('from', v)}
          onClear={() => onChange('from', '')}
          className="w-36"
        />
        <label htmlFor="audit-to" className="text-table text-ink-3">
          đến
        </label>
        <DatePicker
          id="audit-to"
          value={values.to}
          min={values.from || undefined}
          onChange={(v) => onChange('to', v)}
          onClear={() => onChange('to', '')}
          className="w-36"
        />
      </div>
      {SHOW_RESULT && (
        <Select value={values.result} onValueChange={(v) => onChange('result', v)}>
          <SelectTrigger className="w-44" aria-label="Kết quả">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Kết quả: Tất cả</SelectItem>
            <SelectItem value="success">Thành công</SelectItem>
            <SelectItem value="blocked">Bị chặn</SelectItem>
          </SelectContent>
        </Select>
      )}
    </FilterBar>
  );
}
