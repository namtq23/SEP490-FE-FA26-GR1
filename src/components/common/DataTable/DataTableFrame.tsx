import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DataTableFrameProps {
  /** Thanh công cụ (tìm, lọc, sắp xếp) — hiện tách riêng phía trên bảng. */
  toolbar?: ReactNode;
  className?: string;
  /** Thẻ <table className="data-table …"> và phần dưới bảng (phân trang, trống). */
  children: ReactNode;
}

/**
 * Khung chung của mọi bảng danh sách. Thanh công cụ (tìm, lọc, sắp xếp) nằm TÁCH RIÊNG phía trên, không dính
 * vào bảng; bảng là tấm nền đặc (--sheet) + vành mảnh 1px để tách rõ khỏi nền kính của vùng nội dung.
 * DataTable dùng khung này; bảng danh sách đặc thù (vd. NCC gộp theo loại) cũng dùng để giống hệt.
 */
export function DataTableFrame({ toolbar, className, children }: DataTableFrameProps) {
  const table = (
    <div className={cn('overflow-hidden rounded-lg bg-sheet ring-1 ring-rule', !toolbar && className)}>
      {children}
    </div>
  );
  if (!toolbar) return table;
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div>{toolbar}</div>
      {table}
    </div>
  );
}
