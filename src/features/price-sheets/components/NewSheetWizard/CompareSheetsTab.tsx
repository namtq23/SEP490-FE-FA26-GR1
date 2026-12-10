import { GitCompare } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Id } from '@/types/common';
import { MAX_BOARD } from '@/features/rates/utils/compare-board';
import { useSheetDetails } from '../../hooks/use-price-sheets';
import type { PriceSheetRow } from '../../services/price-sheet-view.types';
import { buildSheetCompare } from '../../utils/sheet-compare';
import { MatrixSkeleton } from '../PriceMatrix';
import { SheetCompareTable } from './SheetCompareTable';

interface CompareSheetsTabProps {
  /** Các bảng giá khác của NCC đang chọn (mọi mùa/HĐ/phụ lục, mọi trạng thái). */
  sheets: PriceSheetRow[];
  supplierName?: string;
}

const rowLabel = (r: PriceSheetRow) =>
  `${r.contractCode} v${r.sheet.version}${r.addendumLabel ? ` · ${r.addendumLabel}` : ''} · ${r.seasonName}`;

/**
 * Tab "So sánh": chọn nhiều bảng giá khác cùng NCC (mùa/đợt chào giá khác) và xem số liệu so sánh cụ
 * thể (NET + % chênh so với bảng mốc) ngay khi đang tạo bảng mới. Chỉ đọc — không ảnh hưởng tới bảng
 * đang tạo.
 */
export function CompareSheetsTab({ sheets, supplierName }: CompareSheetsTabProps) {
  const [pickedIds, setPickedIds] = useState<Id[]>(() => sheets.slice(0, 2).map((r) => r.sheet.id));
  const [baselineId, setBaselineId] = useState<Id>();
  const details = useSheetDetails(pickedIds);

  const baseline = baselineId && pickedIds.includes(baselineId) ? baselineId : pickedIds[0];
  const loadedDetails = details.flatMap((d) => (d.data ? [d.data] : []));
  const loading = pickedIds.length > 0 && loadedDetails.length < pickedIds.length;
  const compare = useMemo(
    () => (!loading && baseline ? buildSheetCompare(loadedDetails, baseline) : null),
    [loading, baseline, loadedDetails],
  );

  if (sheets.length === 0)
    return (
      <EmptyState
        icon={GitCompare}
        title="Chưa có bảng giá khác để so sánh"
        description={`${supplierName ?? 'Nhà cung cấp này'} chưa có bảng giá nào ở mùa hoặc hợp đồng khác.`}
      />
    );

  const toggle = (id: Id) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_BOARD ? prev : [...prev, id],
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-table font-medium text-ink">
          Chọn bảng giá để so sánh (tối đa {MAX_BOARD})
        </span>
        <div className="flex flex-col gap-1.5">
          {sheets.map((r) => (
            <label key={r.sheet.id} className="flex items-center gap-2 text-table text-ink">
              <Checkbox
                checked={pickedIds.includes(r.sheet.id)}
                disabled={!pickedIds.includes(r.sheet.id) && pickedIds.length >= MAX_BOARD}
                onCheckedChange={() => toggle(r.sheet.id)}
              />
              <span>
                {rowLabel(r)} · {r.progress.filled}/{r.progress.total} ô
              </span>
            </label>
          ))}
        </div>
      </div>

      {pickedIds.length < 2 ? (
        <p className="px-1 text-caption text-ink-3">Chọn thêm ít nhất 2 bảng giá để so sánh.</p>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="compare-baseline" className="text-table font-medium text-ink">
              Bảng mốc (để tính % chênh)
            </label>
            <Select value={baseline ?? ''} onValueChange={setBaselineId}>
              <SelectTrigger id="compare-baseline" className="w-full max-w-lg min-w-0">
                <SelectValue placeholder="Chọn bảng mốc" className="truncate" />
              </SelectTrigger>
              <SelectContent>
                {sheets
                  .filter((r) => pickedIds.includes(r.sheet.id))
                  .map((r) => (
                    <SelectItem key={r.sheet.id} value={r.sheet.id}>
                      {rowLabel(r)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-h-0 overflow-hidden rounded-md border border-rule">
            {compare ? (
              <SheetCompareTable compare={compare} currency={loadedDetails[0]?.sheet.currency ?? 'VND'} />
            ) : (
              <MatrixSkeleton />
            )}
          </div>
        </>
      )}
    </div>
  );
}
