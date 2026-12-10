import { useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { matchesSearch } from '@/lib/text-search';
import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { TourField } from './TourUi';

/**
 * Khu vực của một ngày (UC-T04): dùng ở form sửa ngày của tour mẫu và của chương trình đoàn.
 * Hỗ trợ tìm kiếm và chọn nhiều khu vực cho một ngày tour.
 */
export function DayPlaceFields({
  areaIds,
  onChange,
}: {
  areaIds: number[];
  nights?: number;
  onChange: (patch: { administrativeAreaId?: number | null; administrativeAreaIds?: number[]; nights?: number }) => void;
}) {
  const areas = useAreas();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const allAreas = areas.data ?? [];
  const filteredAreas = allAreas.filter((a) => matchesSearch(a.name, search));
  const selectedAreas = areaIds
    .map((id) => allAreas.find((a) => Number(a.id) === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const toggleArea = (id: number) => {
    const next = areaIds.includes(id) ? areaIds.filter((x) => x !== id) : [...areaIds, id];
    onChange({ administrativeAreaIds: next, administrativeAreaId: next[0] ?? null });
  };

  return (
    <>
      <TourField label="Khu vực của ngày">
        <div className="flex flex-col gap-2">
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next) setSearch('');
            }}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                aria-label="Khu vực của ngày"
                className="h-9 w-full justify-between font-normal"
              >
                <span className="truncate text-left">
                  {selectedAreas.length ? `Đã chọn ${selectedAreas.length} khu vực` : 'Chọn khu vực…'}
                </span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-0">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Gõ tên tỉnh / thành phố…"
                  value={search}
                  onValueChange={setSearch}
                />
                <CommandList className="max-h-60">
                  <CommandEmpty>Không tìm thấy khu vực.</CommandEmpty>
                  <CommandGroup>
                    {filteredAreas.map((a) => {
                      const numId = Number(a.id);
                      const checked = areaIds.includes(numId);
                      return (
                        <CommandItem key={a.id} value={a.name} onSelect={() => toggleArea(numId)}>
                          <span>{a.name}</span>
                          {checked && <Check aria-hidden="true" className="ml-auto size-4" />}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          {selectedAreas.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedAreas.map((a) => (
                <Badge key={a.id} variant="neutral" className="gap-1 pr-1">
                  <span>{a.name}</span>
                  <button
                    type="button"
                    aria-label={`Bỏ ${a.name}`}
                    onClick={() => toggleArea(Number(a.id))}
                    className="rounded-sm p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </TourField>
    </>
  );
}
