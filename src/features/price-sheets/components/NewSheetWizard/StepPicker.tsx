import { Check, ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { matchesSearch } from '@/lib/text-search';

export interface StepOption {
  value: string;
  label: string;
  /** Mô tả phụ / badge cạnh mục. */
  hint?: ReactNode;
  disabled?: boolean;
}

interface StepPickerProps {
  step: number;
  /** "NCC", "HĐ", "Mùa". */
  name: string;
  placeholder: string;
  value?: string;
  valueLabel?: ReactNode;
  options: StepOption[];
  onSelect: (value: string) => void;
  disabled?: boolean;
  emptyText: string;
  searchPlaceholder: string;
}

/** Bước chọn tuần tự trên thanh tiến độ (Combobox = Popover + Command). */
export function StepPicker(p: StepPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const done = !!p.value;
  const filtered = p.options.filter((o) => matchesSearch(`${o.label} ${o.value}`, search));
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={p.disabled}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule-strong bg-sheet px-2.5 text-table text-ink hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`Bước ${p.step}: chọn ${p.name}`}
        >
          {done ? (
            <Check aria-hidden className="size-3.5 text-primary" />
          ) : (
            <span className="grid size-4 place-items-center rounded-full bg-primary-wash font-mono text-mono text-primary-ink">
              {p.step}
            </span>
          )}
          <span className="text-ink-3">{p.name} ·</span>
          <span className={done ? 'font-medium' : 'text-ink-3'}>{done ? p.valueLabel : p.placeholder}</span>
          <ChevronDown aria-hidden className="size-3.5 text-ink-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[380px] p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder={p.searchPlaceholder} value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>{p.emptyText}</CommandEmpty>
            {filtered.map((o) => (
              <CommandItem
                key={o.value}
                value={`${o.label} ${o.value}`}
                disabled={o.disabled}
                onSelect={() => {
                  p.onSelect(o.value);
                  setOpen(false);
                }}
              >
                <Check
                  aria-hidden
                  className={o.value === p.value ? 'size-3.5 text-primary' : 'size-3.5 opacity-0'}
                />
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.hint}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
