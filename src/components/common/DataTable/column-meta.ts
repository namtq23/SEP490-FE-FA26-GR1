import type { RowData } from '@tanstack/react-table';

/** Mở rộng meta cột của TanStack Table: căn lề (cột tiền căn phải) và lớp tuỳ chỉnh. */
declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'left' | 'right' | 'center';
    className?: string;
  }
}

export const ALIGN_CLASS = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const;
