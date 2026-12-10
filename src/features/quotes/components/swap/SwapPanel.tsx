import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { KeyboardHint } from '@/components/common/KeyboardHint';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandList } from '@/components/ui/command';
import { Skeleton } from '@/components/ui/skeleton';
import { now } from '@/lib/clock';
import { formatDayMonth } from '@/lib/format';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { matchesSearch } from '@/lib/text-search';
import { useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useRateChoices } from '../../hooks/use-quotes';
import type { QuotationItem } from '../../services/quotation.types';
import { serviceDateOf } from '../../utils/item-calc';
import { previewQuote, swapDeltas } from '../../utils/swap';
import { optionNames, optionTitle } from '../../utils/tour-options';
import { itemNames } from '../itinerary/item-meta';
import { NET_UNITS } from '../drawer/rate-display';
import type { SwapContextValue } from './swap-context';
import { choiceLabel, choiceNames } from './swap-format';
import { SWAP_GRID, SwapChoiceRow } from './SwapChoiceRow';
import { VariantMenu } from './VariantMenu';

interface SwapPanelProps {
  item: QuotationItem;
  swap: SwapContextValue;
  onDone: () => void;
}

/**
 * Nội dung popover "Đổi": lựa chọn cùng loại, cùng khu vực, còn hiệu lực ngày dùng, cùng phân khúc.
 * ↑/↓ hoặc rê chuột = xem trước số trong panel tổng; Enter/bấm = thay; "Thêm làm phương án" = B/C.
 */
export function SwapPanel({ item, swap, onDone }: SwapPanelProps) {
  const { quote, ctx } = swap;
  const useDate = serviceDateOf(quote.departureDate, item.dayNo);
  const regionId = item.regionId ?? quote.itinerary.find((d) => d.dayNo === item.dayNo)?.regionId;
  const choices = useRateChoices({
    serviceType: item.serviceType,
    useDate,
    segmentId: quote.segmentId,
    regionId,
  });
  const stars = new Map((useStarTiers().data ?? []).map((t) => [t.id, t.name]));
  const [active, setActive] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const at = useMemo(() => now(), []);
  const preview = useMemo(
    () => (ctx && choices.data ? swapDeltas(quote, ctx, item.id, choices.data, at) : undefined),
    [quote, ctx, item.id, choices.data, at],
  );
  const { primary } = itemNames(item);
  const current = choices.data?.find((c) => c.cellId === item.sourceCellId);
  const fromLabel = current ? choiceNames(current).primary : primary;
  const names = optionNames(quote);
  const activeRow = preview?.rows.find((r) => r.choice.cellId === active);
  const filteredRows = (preview?.rows ?? []).filter((r) => {
    const n = choiceNames(r.choice);
    return matchesSearch(
      `${r.choice.supplierName} ${r.choice.serviceName} ${r.choice.serviceCode} ${n.primary} ${n.secondary}`,
      search,
    );
  });

  const highlight = (cellId: string) => {
    setActive(cellId);
    const row = preview?.rows.find((r) => r.choice.cellId === cellId);
    swap.setPreview(
      row
        ? {
            itemId: item.id,
            quote: previewQuote(quote, item.id, row.choice, at),
            label: `${fromLabel} → ${choiceLabel(row.choice)}`,
          }
        : null,
    );
  };
  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    await task();
    setBusy(false);
    onDone();
  };

  return (
    <Command
      value={active}
      onValueChange={highlight}
      loop
      shouldFilter={false}
      className="min-h-0 flex-1 bg-sheet"
      label={`Đổi ${primary}`}
    >
      <div className="flex flex-col gap-0.5 border-b border-rule px-3 pt-2.5 pb-2">
        <p className="font-serif text-body font-semibold text-ink">Đổi {primary}</p>
        <p className="text-caption text-ink-3">
          {SERVICE_TYPE_LABELS[item.serviceType]} · Ngày {item.dayNo} ·{' '}
          {swap.regionName(item.dayNo) ?? 'mọi khu vực'}
          {swap.segmentName ? ` · ${swap.segmentName}` : ''} · dùng {formatDayMonth(useDate)} · Δ trên phương
          án {preview ? optionTitle(preview.option, names) : '…'}
        </p>
        <p className="text-caption text-ink-2">
          Đang dùng: <span className="font-semibold text-ink">{item.supplierName}</span> ·{' '}
          {item.serviceType === 'hotel' ? item.serviceName : fromLabel} ·{' '}
          <MoneyText
            value={item.snapshot.net}
            currency={item.snapshot.currency}
            unit={NET_UNITS[item.serviceType]}
          />
        </p>
      </div>
      <CommandInput
        placeholder="Tìm NCC, dịch vụ…"
        aria-label="Tìm lựa chọn thay thế"
        value={search}
        onValueChange={setSearch}
      />
      <div
        className={`${SWAP_GRID} border-b border-rule bg-sheet-2 px-4 py-1 text-label text-ink-3 uppercase`}
      >
        <span>Lựa chọn</span>
        <span className="text-right">NET</span>
        <span className="text-right">Δ vốn</span>
        <span className="text-right">Δ /pax</span>
        <span className="text-right">Lãi</span>
      </div>
      <CommandList className="max-h-80 min-h-24 flex-1 p-1" aria-label="Lựa chọn thay thế">
        {choices.error ? (
          <div className="p-2">
            <Banner variant="danger" title="Chưa tải được Kho giá" detail={choices.error.message} />
          </div>
        ) : !preview ? (
          <div className="flex flex-col gap-1.5 p-2" aria-busy="true">
            {[0, 1, 2].map((k) => (
              <Skeleton key={k} className="h-9 w-full" />
            ))}
          </div>
        ) : (
          <>
            <CommandEmpty className="px-3 py-6 text-center text-caption text-ink-3">
              {search
                ? 'Không tìm thấy lựa chọn phù hợp.'
                : `Không có lựa chọn ${SERVICE_TYPE_LABELS[item.serviceType].toLowerCase()} khác còn hiệu lực ngày ${formatDayMonth(useDate)} cho phân khúc này.`}
            </CommandEmpty>
            {filteredRows.map((row) => (
              <SwapChoiceRow
                key={row.choice.cellId}
                delta={row}
                useDate={useDate}
                floorPct={ctx?.marginFloorPct ?? null}
                starName={row.choice.starTierId ? stars.get(row.choice.starTierId) : undefined}
                onSelect={() => void run(() => swap.apply(item.id, row.choice))}
              />
            ))}
          </>
        )}
      </CommandList>
      <div className="flex flex-wrap items-center gap-2 border-t border-rule px-3 py-2 text-caption text-ink-3">
        <span className="flex items-center gap-1">
          <KeyboardHint keys={['↑']} /> <KeyboardHint keys={['↓']} /> xem trước
        </span>
        <span className="flex items-center gap-1">
          <KeyboardHint keys={['Enter']} /> thay
        </span>
        <span className="flex items-center gap-1">
          <KeyboardHint keys={['Esc']} /> huỷ
        </span>
        <span className="ml-auto flex items-center gap-2">
          <VariantMenu
            quote={quote}
            item={item}
            disabled={!activeRow || busy}
            onPick={(target) =>
              activeRow && void run(() => swap.addVariant(item.id, activeRow.choice, target))
            }
          />
          <Button
            size="sm"
            disabled={!activeRow || busy}
            onClick={() => activeRow && void run(() => swap.apply(item.id, activeRow.choice))}
          >
            Thay dòng này
          </Button>
        </span>
      </div>
      <p className="border-t border-rule bg-sheet-2 px-3 py-1.5 text-caption text-ink-3">
        Giá bán dòng mới theo markup {quote.markupPct}% · giá vốn lấy snapshot Kho giá lúc đổi.
      </p>
    </Command>
  );
}
