import { TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { CommandItem } from '@/components/ui/command';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { formatMarginPct } from '../../utils/margin-format';
import type { SwapDelta } from '../../utils/swap';
import { NET_UNITS } from '../drawer/rate-display';
import { choiceNames, signedUsd } from './swap-format';

export const SWAP_GRID = 'grid grid-cols-[minmax(0,1fr)_7rem_4.75rem_4.25rem_3.75rem] items-center gap-x-2';

interface SwapChoiceRowProps {
  delta: SwapDelta;
  useDate: string;
  floorPct: number | null;
  starName?: string;
  onSelect: () => void;
}

const tone = (v: number) => (v > 0.005 ? 'text-gold-ink' : v < -0.005 ? 'text-success' : 'text-ink-3');

/** Một lựa chọn: tên + cờ · NET (tiền gốc) · Δ vốn tổng · Δ giá/pax · lãi % sau đổi. */
export function SwapChoiceRow({ delta, useDate, floorPct, starName, onSelect }: SwapChoiceRowProps) {
  const c = delta.choice;
  const { primary, secondary } = choiceNames(c);
  const contractLapses = c.contractValidTo < useDate;
  const flags = [
    delta.sameFamily && (c.serviceType === 'vehicle' ? 'Cùng tuyến' : 'Cùng NCC'),
    starName,
    `Kho giá · bản ${c.sheetVersion}`,
    `hiệu lực đến ${formatDate(c.validTo)}`,
  ].filter(Boolean);

  return (
    <CommandItem
      value={c.cellId}
      keywords={[c.supplierName, c.serviceName, c.serviceCode]}
      onSelect={onSelect}
      className={cn(SWAP_GRID, 'rounded-sm px-2 py-1.5 text-table data-[selected=true]:bg-primary-wash')}
    >
      <span className="min-w-0">
        <span className="block truncate">
          <span className="font-semibold text-ink">{primary}</span>
          <span className="text-caption text-ink-3"> · {secondary}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1 truncate text-caption text-ink-3">
          {contractLapses && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-gold-ink">
              <TriangleAlert aria-hidden className="size-3 text-gold" /> HĐ hết hạn trước ngày dùng ·
            </span>
          )}
          {flags.join(' · ')}
        </span>
      </span>
      <span className="text-right">
        <MoneyText
          value={c.net}
          currency={c.currency}
          unit={NET_UNITS[c.serviceType]}
          className="text-caption"
        />
      </span>
      <span className={cn('num text-right', tone(delta.costDeltaUsd))}>{signedUsd(delta.costDeltaUsd)}</span>
      <span className={cn('num text-right font-semibold', tone(delta.perPaxDeltaUsd))}>
        {signedUsd(delta.perPaxDeltaUsd)}
      </span>
      <span
        className={cn(
          'num inline-flex items-center justify-end gap-0.5',
          delta.belowFloor && 'text-gold-ink',
        )}
      >
        {delta.belowFloor && <TriangleAlert aria-label="dưới sàn" className="size-3 text-gold" />}
        {formatMarginPct(delta.marginPct, floorPct)}
      </span>
    </CommandItem>
  );
}
