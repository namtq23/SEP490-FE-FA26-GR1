import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Loader2, MapPin } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { cn } from '@/lib/utils';
import { addressText, type AddressOption } from './address-text';

interface AddressAutocompleteProps {
  id?: string;
  value: string;
  onChange: (text: string) => void;
  /** Chọn một gợi ý — nơi dùng tự quyết điền thêm gì (vd khu vực). */
  onPick: (option: AddressOption, fullText: string) => void;
  onBlur?: () => void;
  /** Khoá cache gợi ý: đổi khu vực thì gợi ý được tải lại. */
  scopeKey: string;
  fetchSuggestions: (q: string) => Promise<AddressOption[]>;
  placeholder?: string;
  maxLength?: number;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

/**
 * Ô địa chỉ có gợi ý: gõ → debounce 400ms → gọi API (≥ 2 ký tự). Vẫn cho gõ tay khi không có gợi ý phù hợp.
 * Bàn phím: ↑/↓ chọn, Enter điền, Esc đóng.
 */
export function AddressAutocomplete({
  id,
  value,
  onChange,
  onPick,
  onBlur,
  scopeKey,
  fetchSuggestions,
  placeholder,
  maxLength,
  ...aria
}: AddressAutocompleteProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // Chỉ gọi API sau khi người dùng gõ (giá trị có sẵn khi sửa NCC không tự mở gợi ý).
  const [typed, setTyped] = useState(false);
  const q = useDebouncedValue(value.trim());

  const suggestions = useQuery<AddressOption[]>({
    queryKey: ['address-suggestions', scopeKey, q],
    queryFn: () => fetchSuggestions(q),
    enabled: typed && q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  const options = suggestions.data ?? [];
  const showList = open && typed && q.length >= 2;

  const pick = (option: AddressOption) => {
    const text = addressText(option);
    onChange(text);
    onPick(option, text);
    setOpen(false);
    setTyped(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showList || options.length === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + options.length) % options.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(options[active] ?? options[0]!);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        {...aria}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          setTyped(true);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => typed && setOpen(true)}
        // Trễ để kịp nhận click vào gợi ý.
        onBlur={() => {
          setTimeout(() => setOpen(false), 150);
          onBlur?.();
        }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover py-1 text-popover-foreground shadow-md"
        >
          {suggestions.isFetching && options.length === 0 ? (
            <li className="flex items-center gap-2 px-3 py-2 text-caption text-ink-3">
              <Loader2 aria-hidden className="size-4 animate-spin" /> Đang tìm địa chỉ…
            </li>
          ) : suggestions.isError ? (
            <li className="px-3 py-2 text-caption text-danger">Chưa lấy được gợi ý — có thể nhập tay</li>
          ) : options.length === 0 ? (
            <li className="px-3 py-2 text-caption text-ink-3">Không có gợi ý — nhập tay địa chỉ</li>
          ) : (
            options.map((o, i) => (
              <li
                key={o.placeId}
                role="option"
                aria-selected={i === active}
                className={cn('flex cursor-pointer items-start gap-2 px-3 py-2', i === active && 'bg-accent')}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}
              >
                <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
                <span className="grid">
                  <span>{o.label}</span>
                  {o.description && <span className="text-caption text-ink-3">{o.description}</span>}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
