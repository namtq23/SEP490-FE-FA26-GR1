import { GitCompare } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { STATUS_MAP } from '@/components/common/StatusBadge/status-map';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Id } from '@/types/common';
import { usePriceSheet } from '../../hooks/use-price-sheets';
import type { PriceSheetRow } from '../../services/price-sheet-view.types';
import { MatrixSkeleton } from '../PriceMatrix';
import { ReadOnlyPriceMatrix } from '../ReadOnlyPriceMatrix';

interface CompareSheetsTabProps {
  /** Các bảng giá khác của NCC đang chọn (mọi mùa/HĐ/phụ lục, mọi trạng thái). */
  sheets: PriceSheetRow[];
  supplierName?: string;
}

/**
 * Tab "So sánh": xem lại ma trận của một bảng giá khác cùng NCC (mùa/đợt chào giá khác) ngay khi
 * đang tạo bảng mới, khỏi phải mở tab khác. Chỉ đọc — không ảnh hưởng tới bảng đang tạo.
 */
export function CompareSheetsTab({ sheets, supplierName }: CompareSheetsTabProps) {
  const [pickedId, setPickedId] = useState<Id>();
  const sourceId = pickedId ?? sheets[0]?.sheet.id;
  const detail = usePriceSheet(sourceId);

  if (sheets.length === 0)
    return (
      <EmptyState
        icon={GitCompare}
        title="Chưa có bảng giá khác để so sánh"
        description={`${supplierName ?? 'Nhà cung cấp này'} chưa có bảng giá nào ở mùa hoặc hợp đồng khác.`}
      />
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="compare-source" className="text-table font-medium text-ink">
          Bảng giá để so sánh
        </label>
        <Select value={sourceId ?? ''} onValueChange={setPickedId}>
          <SelectTrigger id="compare-source" className="w-full max-w-lg min-w-0">
            <SelectValue placeholder="Chọn bảng giá" className="truncate" />
          </SelectTrigger>
          <SelectContent>
            {sheets.map((r) => (
              <SelectItem key={r.sheet.id} value={r.sheet.id}>
                {r.contractCode} v{r.sheet.version}
                {r.addendumLabel && ` · ${r.addendumLabel}`} · {r.seasonName} ·{' '}
                {STATUS_MAP.priceSheet[r.sheet.status].label} · {r.progress.filled}/{r.progress.total} ô
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="min-h-0 overflow-hidden rounded-md border border-rule">
        {detail.data ? <ReadOnlyPriceMatrix detail={detail.data} /> : <MatrixSkeleton />}
      </div>
    </div>
  );
}
