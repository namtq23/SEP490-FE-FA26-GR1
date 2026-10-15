import type { ColumnDef } from '@tanstack/react-table';
import { Checkbox } from '@/components/ui/checkbox';

/** Cột chọn dòng (thao tác hàng loạt khi có quyền). */
export function selectionColumn<T>(): ColumnDef<T, unknown> {
  return {
    id: '__select',
    enableSorting: false,
    size: 36,
    header: ({ table }) => (
      <Checkbox
        aria-label="Chọn tất cả dòng trên trang"
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
        onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label="Chọn dòng"
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(v) => row.toggleSelected(!!v)}
      />
    ),
  };
}
