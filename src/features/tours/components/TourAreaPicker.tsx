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
          <Command
            filter={(code, term, keywords = []) => {
              const query = normalizeAddress(term);
              if (!query) return 1;
              if (code === query || keywords.some((name) => name.startsWith(query))) return 1;
              return keywords.some((name) => name.includes(query)) ? 0.5 : 0;
            }}
          >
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
                {units.map(({ code, name }) => {
                  const keyword = normalizeAddress(name);
                  const shortName = keyword.replace(
                    /^(thanh pho|tinh|quan|huyen|thi xa|phuong|xa|thi tran|dac khu)\s+/,
                    '',
                  );
                  return (
                    <CommandItem
                      key={code}
                      value={code}
                      keywords={[keyword, shortName]}
                      onSelect={() => {
                        onChange(code);
                        changeOpen(false);
                      }}
                    >
                      {name}
                      {value === code && <Check aria-hidden="true" className="ml-auto" />}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
