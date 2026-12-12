import type { RowData } from '@tanstack/react-table';

/** Mở rộng meta cột của TanStack Table: căn lề (cột tiền căn phải) và lớp tuỳ chỉnh. */
declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'left' | 'right' | 'center';
    /** Căn tên cột; mặc định luôn trái. Đặt 'right' khi muốn tên cột thẳng với số căn phải (vd. Kho giá). */
    headerAlign?: 'left' | 'right';
    className?: string;
  }
}

export const ALIGN_CLASS = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const;
