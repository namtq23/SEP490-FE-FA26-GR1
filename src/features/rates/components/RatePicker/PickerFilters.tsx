import { CalendarDays, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDate } from '@/lib/format';
import { filterServiceTypes, SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { ServiceType } from '@/types/common';
import type { RatePickerContext } from './types';

interface PickerFiltersProps {
  context: RatePickerContext;
  regionName: string;
  segmentName: string;
  useRegion: boolean;
  onRegion: (on: boolean) => void;
  useSegment: boolean;
  onSegment: (on: boolean) => void;
  type?: ServiceType;
  onType: (t: ServiceType | undefined) => void;
  search: string;
  onSearch: (v: string) => void;
}

function Chip({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <li className="inline-flex items-center gap-1 rounded-sm bg-sheet-2 px-2 py-1 text-caption text-ink-2">
      {label}
      {onRemove && (
        <button
          type="button"
          aria-label={`Bỏ lọc ${label}`}
          className="rounded-sm hover:bg-sheet"
          onClick={onRemove}
        >
          <X aria-hidden className="size-3" />
        </button>
      )}
    </li>
  );
}

/** Đầu bộ chọn: chip ngữ cảnh (bỏ được) + ô tìm + loại dịch vụ (DESIGN › price-drawer). */
export function PickerFilters(p: PickerFiltersProps) {
  const types = p.context.types?.length ? p.context.types : SERVICE_TYPE_ORDER;
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap items-center gap-2" aria-label="Ngữ cảnh lọc">
        <li className="inline-flex items-center gap-1 rounded-sm bg-sheet-2 px-2 py-1 text-caption text-ink-2">
          <CalendarDays aria-hidden className="size-3" />
          Ngày dùng {formatDate(p.context.date)}
        </li>
        {p.useRegion && p.regionName && <Chip label={p.regionName} onRemove={() => p.onRegion(false)} />}
        {p.useSegment && p.segmentName && <Chip label={p.segmentName} onRemove={() => p.onSegment(false)} />}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-3"
          />
          <Input
            value={p.search}
            onChange={(e) => p.onSearch(e.target.value)}
            placeholder="Tìm NCC hoặc dịch vụ"
            aria-label="Tìm NCC hoặc dịch vụ"
            className="pl-8"
          />
        </div>
        {types.length > 1 && (
          <Select
            value={p.type ?? 'all'}
            onValueChange={(v) => p.onType(v === 'all' ? undefined : (v as ServiceType))}
          >
            <SelectTrigger aria-label="Loại dịch vụ" className="min-w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Loại: Tất cả</SelectItem>
              {filterServiceTypes(types).map((t) => (
                <SelectItem key={t} value={t}>
                  Loại: {SERVICE_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}
