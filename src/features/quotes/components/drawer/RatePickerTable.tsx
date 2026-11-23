import { SearchX } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Id } from '@/types/common';
import { EffectivePrice } from '@/features/rates/components/EffectivePrice';
import type { EffectiveRate } from '@/features/rates/services/rate-effective.api';
import type { RateEntry } from '@/features/rates/services/rate.types';
import { NET_UNITS, typeLabel, usdOf } from './rate-display';

interface RatePickerTableProps {
  entries: RateEntry[];
  isLoading: boolean;
  exchangeRate: number;
  tiers: Map<Id, string>;
  selected: Id[];
  /** Giá thực theo ngữ cảnh của báo giá (UC-K01); không có = ẩn cột. */
  effective?: { map: Map<Id, EffectiveRate>; loading: boolean };
  onToggle: (cellId: Id) => void;
  /** Rỗng: gợi ý nới lọc (bỏ ngữ cảnh / tắt "Chỉ còn hiệu lực"). */
  onRelax?: () => void;
}

const TH = 'h-row-dense bg-sheet-2 px-2 text-label tracking-[0.06em] text-ink-3 uppercase';

/** Bảng dày 28px có checkbox: dịch vụ/NCC · loại · NET · ≈ US$ · hiệu lực (badge). Bấm dòng để chọn. */
export function RatePickerTable({
  entries,
  isLoading,
  exchangeRate,
  tiers,
  selected,
  effective,
  onToggle,
  onRelax,
}: RatePickerTableProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-1" aria-busy="true" aria-label="Đang tải Kho giá">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
    );
  }
  if (!entries.length) {
    return (
      <EmptyState
        icon={SearchX}
        title="Không có kết quả với bộ lọc này"
        description="Nới lọc: bỏ chip ngày/khu vực/phân khúc hoặc tắt “Chỉ còn hiệu lực”."
        action={
          onRelax && (
            <Button variant="outline" size="sm" onClick={onRelax}>
              Nới lọc
            </Button>
          )
        }
      />
    );
  }
  return (
    <table className="w-full table-fixed border-collapse text-table-dense">
      <caption className="sr-only">Giá NET đã duyệt trong Kho giá</caption>
      <colgroup>
        <col className="w-8" />
        <col />
        <col className="w-28" />
        <col className="w-28" />
        {effective && <col className="w-28" />}
        <col className="w-20" />
        <col className="w-32" />
      </colgroup>
      <thead className="border-b border-rule-strong">
        <tr>
          <th className={TH}>
            <span className="sr-only">Chọn</span>
          </th>
          <th className={cn(TH, 'text-left')}>Dịch vụ / NCC</th>
          <th className={cn(TH, 'text-left')}>Loại</th>
          <th className={cn(TH, 'text-right')}>NET</th>
          {effective && <th className={cn(TH, 'text-right')}>Giá thực</th>}
          <th className={cn(TH, 'text-right')}>≈ US$</th>
          <th className={cn(TH, 'text-left')}>Hiệu lực</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e) => {
          const checked = selected.includes(e.cellId);
          const id = `rate-${e.cellId}`;
          return (
            <tr
              key={e.cellId}
              onClick={(ev) => !(ev.target as HTMLElement).closest('button, label') && onToggle(e.cellId)}
              className={cn(
                'h-row-dense cursor-pointer border-b border-rule hover:bg-sheet-2',
                checked && 'bg-primary-wash hover:bg-primary-wash',
              )}
            >
              <td className="px-2">
                <Checkbox id={id} checked={checked} onCheckedChange={() => onToggle(e.cellId)} />
              </td>
              <td className="truncate px-2">
                <label htmlFor={id} className="cursor-pointer" title={`${e.supplierName} · ${e.serviceName}`}>
                  <span className="font-semibold text-ink">{e.supplierName}</span>
                  <span className="text-ink-3"> · {e.serviceName}</span>
                </label>
              </td>
              <td className="truncate px-2 text-ink-2">{typeLabel(e, tiers)}</td>
              <td className="px-2 text-right">
                <MoneyText value={e.net} currency={e.currency} unit={NET_UNITS[e.serviceType]} />
              </td>
              {effective && (
                <td className="px-2 text-right">
                  <EffectivePrice rate={effective.map.get(e.cellId)} loading={effective.loading} />
                </td>
              )}
              <td className="px-2 text-right">
                <MoneyText value={usdOf(e, exchangeRate)} currency="USD" hideSymbol />
              </td>
              <td className="px-2">
                <StatusBadge entity="rate" status={e.validity} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
