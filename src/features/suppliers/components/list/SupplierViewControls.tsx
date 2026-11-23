import { LayoutList, Rows3 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SUPPLIER_SORT_LABELS, type SupplierSort, type SupplierView } from '../../utils/supplier-list-view';

interface SupplierViewControlsProps {
  view: SupplierView;
  onViewChange: (view: SupplierView) => void;
  sort: SupplierSort;
  onSortChange: (sort: SupplierSort) => void;
  /** Đã lọc một loại dịch vụ → gộp theo loại không còn ý nghĩa. */
  groupDisabled: boolean;
}

/** Cách xem danh sách NCC: gộp theo loại dịch vụ hoặc một danh sách phẳng · sắp xếp theo tên / ngày cập nhật. */
export function SupplierViewControls({
  view,
  onViewChange,
  sort,
  onSortChange,
  groupDisabled,
}: SupplierViewControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={sort} onValueChange={(v) => onSortChange(v as SupplierSort)}>
        <SelectTrigger aria-label="Sắp xếp" size="sm" className="min-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(SUPPLIER_SORT_LABELS) as SupplierSort[]).map((s) => (
            <SelectItem key={s} value={s}>
              Sắp xếp: {SUPPLIER_SORT_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={groupDisabled ? 'list' : view}
        onValueChange={(v) => v && onViewChange(v as SupplierView)}
        aria-label="Cách xem danh sách nhà cung cấp"
      >
        <ToggleGroupItem value="group" disabled={groupDisabled} className="gap-1.5 px-3">
          <Rows3 aria-hidden />
          Theo loại
        </ToggleGroupItem>
        <ToggleGroupItem value="list" className="gap-1.5 px-3">
          <LayoutList aria-hidden />
          Danh sách
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
