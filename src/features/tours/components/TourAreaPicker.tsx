import { useId, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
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
import { normalizeAddress } from '../utils/supplier-area';
import s from './TourResourcePicker.module.css';

export function TourAreaPicker({
  label,
  value,
  units,
  onChange,
  placeholder = 'Tất cả',
}: {
  label: string;
  value: string;
  units: { code: string; name: string }[];
  onChange: (code: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const chosen = units.find((unit) => unit.code === value);
  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setSearch('');
  }

  const query = normalizeAddress(search);
  const filteredUnits = query
    ? units
        .map((unit) => {
          const keyword = normalizeAddress(unit.name);
          const shortName = keyword.replace(
            /^(thanh pho|tinh|quan|huyen|thi xa|phuong|xa|thi tran|dac khu)\s+/,
            '',
          );
          const score =
            unit.code === query || [keyword, shortName].some((name) => name.startsWith(query))
              ? 1
              : [keyword, shortName].some((name) => name.includes(query))
                ? 0.5
                : 0;
          return { unit, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.unit)
    : units;

  return (
    <div className={s.areaField}>
      <label htmlFor={id}>{label}</label>
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={!units.length}
            className={s.areaTrigger}
            onKeyDown={(event) => {
              if (open || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing)
                return;
              if (!/^[\p{L}\p{N}]$/u.test(event.key)) return;
              event.preventDefault();
              setSearch(event.key);
              setOpen(true);
            }}
          >
            <span>{chosen?.name ?? placeholder}</span>
            <ChevronDown aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" aria-label={label} className={s.areaPopover}>
          <Command shouldFilter={false}>
            <CommandInput
              aria-label={'Tìm ' + label.toLowerCase()}
              placeholder="Gõ tên hoặc mã…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList className={s.areaOptions}>
              <CommandEmpty>Không tìm thấy địa bàn.</CommandEmpty>
              <CommandGroup>
                {!search.trim() && (
                  <CommandItem
                    value="all"
                    onSelect={() => {
                      onChange('');
                      changeOpen(false);
                    }}
                  >
                    Tất cả
                    {!value && <Check aria-hidden="true" className="ml-auto" />}
                  </CommandItem>
                )}
                {filteredUnits.map(({ code, name }) => (
                  <CommandItem
                    key={code}
                    value={code}
                    onSelect={() => {
                      onChange(code);
                      changeOpen(false);
                    }}
                  >
                    {name}
                    {value === code && <Check aria-hidden="true" className="ml-auto" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
