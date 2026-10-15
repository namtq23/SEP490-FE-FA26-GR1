import { useId, useState, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { normalizeSearch } from '../../utils/list-filters';

interface PartnerComboboxProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  value: string;
  suggestions: string[];
  onChange: (value: string) => void;
}

/** Đối tác: nhập tự do, gợi ý từ báo giá trước (Combobox — ↑/↓ chọn, Enter điền, Esc đóng). */
export function PartnerCombobox({
  value,
  suggestions,
  onChange,
  onBlur,
  ...inputProps
}: PartnerComboboxProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = normalizeSearch(value);
  const matches = suggestions
    .filter((s) => !q || normalizeSearch(s).includes(q))
    .filter((s) => s !== value)
    .slice(0, 8);
  const shown = open && matches.length > 0;

  const pick = (s: string) => {
    onChange(s);
    setOpen(false);
  };

  return (
    <Popover open={shown} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <Input
          {...inputProps}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={listId}
          aria-activedescendant={shown ? `${listId}-${active}` : undefined}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={(e) => {
            onBlur?.(e);
            setOpen(false);
          }}
          onKeyDown={(e) => {
            if (!shown) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((i) => (i + 1) % matches.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((i) => (i - 1 + matches.length) % matches.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              pick(matches[active] ?? value);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
        />
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <p className="px-2 py-1 text-caption text-ink-3">Đối tác từ báo giá trước</p>
        <ul id={listId} role="listbox" aria-label="Gợi ý đối tác">
          {matches.map((s, i) => (
            <li
              key={s}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn('cursor-pointer rounded-sm px-2 py-1.5 text-table', i === active && 'bg-sheet-2')}
            >
              {s}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
