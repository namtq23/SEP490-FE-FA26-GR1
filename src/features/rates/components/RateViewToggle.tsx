import { Building2, Rows3 } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { RateView } from '../utils/rate-grouping';

interface RateViewToggleProps {
  value: RateView;
  onChange: (view: RateView) => void;
}

/**
 * Chế độ xem Kho giá: "Theo NCC" (gộp; mặc định khi lọc 1 loại, chọn được cả khi xem mọi loại) · "Theo ô giá"
 * (bảng phẳng).
 */
export function RateViewToggle({ value, onChange }: RateViewToggleProps) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={value}
      onValueChange={(v) => v && onChange(v as RateView)}
      aria-label="Chế độ xem Kho giá"
    >
      <ToggleGroupItem value="supplier" className="gap-1.5 px-3">
        <Building2 aria-hidden />
        Theo NCC
      </ToggleGroupItem>
      <ToggleGroupItem value="cell" className="gap-1.5 px-3">
        <Rows3 aria-hidden />
        Theo ô giá
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
