import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatNumber } from '@/lib/format';
import { PAGE_SIZE_OPTIONS } from './page-size';

export interface PaginationBarProps {
  /** Trang hiện tại, tính từ 1. */
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  /** Số dòng đang chọn (bảng có ô tích); 0 = ẩn. */
  selected?: number;
}

/**
 * Chân bảng phân trang dùng chung (25/50/100): "1–25 / 120" · Số dòng · Trang x/y · ‹ ›.
 * DataTable dùng qua DataTablePagination; bảng tự viết (Yêu cầu tour, Đối tác, Tour mẫu) dùng trực tiếp.
 */
export function PaginationBar({
  page,
  pageCount,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  selected = 0,
}: PaginationBarProps) {
  const pages = Math.max(1, pageCount);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-3 py-2 text-caption text-ink-3">
      <span aria-live="polite">
        {selected > 0 && (
          <span className="mr-3 font-semibold text-ink">Đã chọn {formatNumber(selected)}</span>
        )}
        {formatNumber(from)}–{formatNumber(to)} / {formatNumber(total)}
      </span>
      <div className="flex items-center gap-2">
        <span>Số dòng</span>
        <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
          <SelectTrigger size="sm" className="w-20" aria-label="Số dòng mỗi trang">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="tabular-nums">
          Trang {Math.min(page, pages)}/{pages}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Trang trước"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Trang sau"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
