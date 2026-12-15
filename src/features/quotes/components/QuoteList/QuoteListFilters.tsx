import { CalendarRange, ChevronDown } from 'lucide-react';
import { DatePicker } from '@/components/common/DatePicker';
import { FilterBar, useFilterBarSearch } from '@/components/common/FilterBar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDate } from '@/lib/format';
import type { QuoteListFilter } from '../../utils/list-filters';

const ALL = 'all';

interface QuoteListFiltersProps {
  values: QuoteListFilter;
  partners: string[];
  isFiltered: boolean;
  onChange: (patch: Partial<QuoteListFilter>) => void;
  onClear: () => void;
  /** Dùng lại cho danh sách khác cùng dạng bộ lọc (vd đoàn khách). */
  searchPlaceholder?: string;
}

function rangeLabel(from: string, to: string): string {
  if (!from && !to) return 'Tất cả';
  if (from && to) return `${formatDate(from)} – ${formatDate(to)}`;
  return from ? `từ ${formatDate(from)}` : `đến ${formatDate(to)}`;
}

/** Thanh lọc danh sách báo giá: tìm theo mã/đối tác/tour · đối tác · khoảng khởi hành (ghi lên URL). */
export function QuoteListFilters({
  values,
  partners,
  isFiltered,
  onChange,
  onClear,
  searchPlaceholder = 'Tìm theo mã, đối tác, tour',
}: QuoteListFiltersProps) {
  const [search, setSearch] = useFilterBarSearch(values.search, (next) => onChange({ search: next }));
  return (
    <FilterBar
      search={search}
      onSearchChange={setSearch}
      searchPlaceholder={searchPlaceholder}
      isFiltered={isFiltered}
      onClear={onClear}
    >
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="justify-between gap-2 font-normal">
            <CalendarRange aria-hidden className="text-ink-3" />
            Khởi hành: {rangeLabel(values.from, values.to)}
            <ChevronDown aria-hidden className="text-ink-3" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="quote-from" className="text-caption text-ink-2">
                Từ ngày
              </Label>
              <DatePicker
                id="quote-from"
                value={values.from}
                max={values.to || undefined}
                onChange={(v) => onChange({ from: v })}
                className="w-full"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="quote-to" className="text-caption text-ink-2">
                Đến ngày
              </Label>
              <DatePicker
                id="quote-to"
                value={values.to}
                min={values.from || undefined}
                onChange={(v) => onChange({ to: v })}
                className="w-full"
              />
            </div>
          </div>
          {(values.from || values.to) && (
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => onChange({ from: '', to: '' })}>
              Bỏ lọc ngày
            </Button>
          )}
        </PopoverContent>
      </Popover>
      <Select value={values.partner || ALL} onValueChange={(v) => onChange({ partner: v === ALL ? '' : v })}>
        <SelectTrigger className="w-56" aria-label="Lọc theo đối tác">
          <span className="text-ink-3">Đối tác:</span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Tất cả</SelectItem>
          {partners.map((p) => (
            <SelectItem key={p} value={p}>
              {p}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FilterBar>
  );
}
