import { keepPreviousData, useQuery, type QueryKey } from '@tanstack/react-query';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  /** Dòng phụ (mã, khu vực…). */
  hint?: ReactNode;
  disabled?: boolean;
}

interface SearchableSelectProps {
  id?: string;
  value: string | null | undefined;
  onChange: (value: string | null, option: SelectOption | null) => void;
  /** Khoá query gốc; chữ tìm kiếm được nối thêm vào cuối. */
  queryKey: QueryKey;
  /** Gọi API danh sách có `search` + `pageSize` nhỏ, trả về các lựa chọn. */
  fetchOptions: (search: string) => Promise<SelectOption[]>;
  /** Nhãn của giá trị đang chọn (giá trị có thể không nằm trong trang kết quả hiện tại). */
  selectedLabel?: ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Cho bỏ chọn bằng cách bấm lại mục đang chọn. */
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

/**
 * Dropdown có ô gõ để tìm (Popover + Command): gõ → debounce 400ms → gọi API theo `search`.
 * Không tải hết danh sách; chỉ gọi khi mở. Lọc phía server (`shouldFilter={false}`).
 */
export function SearchableSelect({
  id,
  value,
  onChange,
  queryKey,
  fetchOptions,
  selectedLabel,
  placeholder = 'Chọn…',
  searchPlaceholder = 'Gõ để tìm…',
  emptyText = 'Không có kết quả',
  clearable,
  disabled,
  className,
  ...aria
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim());

  const options = useQuery({
    queryKey: [...queryKey, 'options', debounced],
    queryFn: () => fetchOptions(debounced),
    enabled: open,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const current = options.data?.find((o) => o.value === value);
  const label = current?.label ?? selectedLabel;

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
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          {...aria}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-rule-strong bg-sheet px-3 text-left text-body',
            'focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
            'aria-invalid:border-danger',
            className,
          )}
        >
          <span className={cn('truncate', !value && 'text-ink-3')}>
            {value ? (label ?? value) : placeholder}
          </span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-ink-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder={searchPlaceholder} value={search} onValueChange={setSearch} />
          <CommandList>
            {options.isFetching && !options.data ? (
              <div className="flex items-center gap-2 px-3 py-4 text-caption text-ink-3">
                <Loader2 aria-hidden className="size-4 animate-spin" /> Đang tải…
              </div>
            ) : options.isError ? (
              <div className="px-3 py-4 text-caption text-danger">Chưa tải được — Thử lại</div>
            ) : (
              <CommandEmpty>{emptyText}</CommandEmpty>
            )}
            {options.data?.map((option) => (
              <CommandItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                onSelect={() => {
                  const unselect = clearable && option.value === value;
                  onChange(unselect ? null : option.value, unselect ? null : option);
                  setOpen(false);
                  setSearch('');
                }}
              >
                <Check
                  aria-hidden
                  className={cn('size-4', option.value === value ? 'opacity-100' : 'opacity-0')}
                />
                <span className="grid">
                  <span>{option.label}</span>
                  {option.hint && <span className="text-caption text-ink-3">{option.hint}</span>}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
