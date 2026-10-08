import { Building2, Rows3 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { RateView } from '../utils/rate-grouping';

interface RateViewToggleProps {
  value: RateView;
  onChange: (view: RateView) => void;
  /** "Theo NCC" cần lọc đúng 1 loại dịch vụ. */
  supplierDisabled: boolean;
}

/** Chế độ xem Kho giá: "Theo NCC" (gộp, mặc định khi lọc 1 loại) · "Theo ô giá" (bảng phẳng). */
export function RateViewToggle({ value, onChange, supplierDisabled }: RateViewToggleProps) {
  const supplier = (
    <ToggleGroupItem value="supplier" disabled={supplierDisabled} className="gap-1.5 px-3">
      <Building2 aria-hidden />
      Theo NCC
    </ToggleGroupItem>
  );
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={value}
      onValueChange={(v) => v && onChange(v as RateView)}
      aria-label="Chế độ xem Kho giá"
    >
      {supplierDisabled ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-flex">
              {supplier}
            </span>
          </TooltipTrigger>
          <TooltipContent>Chọn một loại dịch vụ để xem theo NCC</TooltipContent>
        </Tooltip>
      ) : (
        supplier
      )}
      <ToggleGroupItem value="cell" className="gap-1.5 px-3">
        <Rows3 aria-hidden />
        Theo ô giá
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
