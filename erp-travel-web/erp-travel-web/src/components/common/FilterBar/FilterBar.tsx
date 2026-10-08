import { Lock, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Tối đa 4 bộ lọc hiện sẵn (Select/Combobox/Switch…). */
  children?: ReactNode;
  /** "Thêm bộ lọc" (Popover) cho bộ lọc phụ. */
  moreFilters?: ReactNode;
  /** Bộ lọc bị khoá theo quyền, vd ["Bộ phận: Lưu trú"]. */
  lockedChips?: string[];
  /** Hiện "Xoá lọc" khi đang lọc. */
  isFiltered?: boolean;
  onClear?: () => void;
  className?: string;
}

/** Thanh lọc: ô tìm + bộ lọc + chip khoá theo quyền + "Xoá lọc". */
export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm…',
  children,
  moreFilters,
  lockedChips,
  isFiltered,
  onClear,
  className,
}: FilterBarProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)} role="search">
      {onSearchChange && (
        <div className="relative w-full max-w-xs">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-3"
          />
          <Input
            value={search ?? ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-8"
          />
        </div>
      )}
      {children}
      {moreFilters}
      {lockedChips?.map((chip) => (
        <Badge key={chip} variant="neutral" className="gap-1">
          <Lock aria-hidden />
          {chip}
        </Badge>
      ))}
      {isFiltered && onClear && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X aria-hidden />
          Xoá lọc
        </Button>
      )}
    </div>
  );
}
