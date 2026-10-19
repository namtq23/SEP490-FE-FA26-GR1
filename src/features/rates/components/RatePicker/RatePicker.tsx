import { ArrowLeft, GitCompare, Plus } from 'lucide-react';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { DataTable } from '@/components/common/DataTable';
import { DisabledReason } from '@/components/common/DisabledReason';
import { Button } from '@/components/ui/button';
import { useRateCatalog } from '../../hooks/use-rate-catalog';
import { useRateSearch } from '../../hooks/use-rates';
import type { RateEntry } from '../../services/rate.types';
import { compareBlockReason, DEFAULT_EXCHANGE_RATE, MAX_COMPARE } from '../../utils/rate-compare';
import { rateColumns } from '../rate-columns';
import { RateCompareTable } from '../RateCompareTable';
import { RateEmpty } from '../RateEmpty';
import { PickerFilters } from './PickerFilters';
import type { RatePickerProps } from './types';

/**
 * Bộ chọn giá từ Kho giá — dùng lại được (ngăn Kho giá trong Trình tạo báo giá).
 * Lọc sẵn theo ngữ cảnh (ngày dùng, khu vực, phân khúc, loại); bỏ chip để nới lọc. Giá chưa/hết
 * hiệu lực vào ngày dùng vẫn chọn được nhưng có cờ. Chọn 2–3 mục cùng loại → So sánh (thay nội dung, có "← Quay lại").
 */
export function RatePicker({
  context,
  onAdd,
  addLabel = 'Thêm',
  exchangeRate = DEFAULT_EXCHANGE_RATE,
  onCancel,
}: RatePickerProps) {
  const catalog = useRateCatalog();
  const [useRegion, setUseRegion] = useState(!!context.regionId);
  const [useSegment, setUseSegment] = useState(!!context.segmentId);
  const [type, setType] = useState(context.types?.length === 1 ? context.types[0] : undefined);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<RateEntry[]>([]);
  const [comparing, setComparing] = useState(false);
  const rates = useRateSearch({
    useDate: context.date,
    regionId: useRegion ? context.regionId : undefined,
    segmentId: useSegment ? context.segmentId : undefined,
    serviceType: type,
    onlyValid: false,
    search: search.trim() || undefined,
  });
  const data = useMemo(
    () => (rates.data ?? []).filter((e) => !context.types?.length || context.types.includes(e.serviceType)),
    [rates.data, context.types],
  );
  const toggle = useCallback(
    (entry: RateEntry) =>
      setPicked((prev) =>
        prev.some((e) => e.cellId === entry.cellId)
          ? prev.filter((e) => e.cellId !== entry.cellId)
          : [...prev, entry],
      ),
    [],
  );
  const columns = useMemo(
    () =>
      rateColumns({
        selected: picked.map((e) => e.cellId),
        onToggle: toggle,
        useDate: context.date,
        exchangeRate,
        segmentName: catalog.segmentName,
        starTierName: catalog.starTierName,
        type,
        showSegment: !useSegment,
      }),
    [picked, toggle, context.date, exchangeRate, catalog.segmentName, catalog.starTierName, type, useSegment],
  );
  const selection = useMemo(() => Object.fromEntries(picked.map((e) => [e.cellId, true])), [picked]);
  const compareReason =
    picked.length > MAX_COMPARE ? `So sánh tối đa ${MAX_COMPARE} mục` : compareBlockReason(picked);

  if (comparing)
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setComparing(false)}>
          <ArrowLeft aria-hidden />
          Quay lại
        </Button>
        <RateCompareTable
          entries={picked}
          segmentName={catalog.segmentName}
          starTierName={catalog.starTierName}
          exchangeRate={exchangeRate}
          onRemove={(id) => {
            const next = picked.filter((e) => e.cellId !== id);
            setPicked(next);
            if (next.length < 2) setComparing(false);
          }}
        />
        <Footer count={picked.length} addLabel={addLabel} onAdd={() => onAdd(picked)} onCancel={onCancel} />
      </div>
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <PickerFilters
        context={context}
        regionName={catalog.regionName(context.regionId)}
        segmentName={context.segmentId ? catalog.segmentName(context.segmentId) : ''}
        useRegion={useRegion}
        onRegion={setUseRegion}
        useSegment={useSegment}
        onSegment={setUseSegment}
        type={type}
        onType={setType}
        search={search}
        onSearch={setSearch}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <DataTable
          caption="Giá trong Kho giá theo ngữ cảnh"
          density="dense"
          columns={columns}
          data={data}
          isLoading={rates.isLoading}
          getRowId={(e) => e.cellId}
          rowSelection={selection}
          onRowClick={toggle}
          empty={
            <RateEmpty
              filtered
              onlyValid={false}
              onShowAll={() => undefined}
              onClear={() => {
                setUseRegion(false);
                setUseSegment(false);
                setSearch('');
              }}
            />
          }
        />
      </div>
      <Footer
        count={picked.length}
        addLabel={addLabel}
        onAdd={() => onAdd(picked)}
        onCancel={onCancel}
        compare={
          <DisabledReason reason={compareReason}>
            <Button variant="outline" disabled={!!compareReason} onClick={() => setComparing(true)}>
              <GitCompare aria-hidden />
              So sánh
            </Button>
          </DisabledReason>
        }
      />
    </div>
  );
}

function Footer(p: {
  count: number;
  addLabel: string;
  onAdd: () => void;
  onCancel?: () => void;
  compare?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 border-t border-rule-strong pt-3">
      <span className="mr-auto text-caption text-ink-3" aria-live="polite">
        Đã chọn {p.count}
      </span>
      {p.onCancel && (
        <Button variant="ghost" onClick={p.onCancel}>
          Huỷ
        </Button>
      )}
      {p.compare}
      <Button disabled={p.count === 0} onClick={p.onAdd}>
        <Plus aria-hidden />
        {p.addLabel}
      </Button>
    </div>
  );
}
