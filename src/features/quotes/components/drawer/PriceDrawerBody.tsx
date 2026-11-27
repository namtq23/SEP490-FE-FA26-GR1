import { ArrowLeft, CalendarDays, Info, PenLine, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type { Id, ServiceType } from '@/types/common';
import { useEffectiveRates } from '@/features/rates/hooks/use-effective-rates';
import { useRateSearch } from '@/features/rates/hooks/use-rates';
import { useApiQuotationRates } from '../../hooks/use-api-quotation-rates';
import { Banner } from '@/components/common/Banner';
import type { RateEntry } from '@/features/rates/services/rate.types';
import { RateCompareTable } from '@/features/rates/components/RateCompareTable';
import { useRateCatalog } from '@/features/rates/hooks/use-rate-catalog';
import { useStarTiers } from '@/features/settings/hooks/use-catalog';
import { optionOf } from '../../utils/tour-options';
import { ManualItemForm } from './ManualItemForm';
import type { PriceDrawerProps } from './PriceDrawer';
import { PriceDrawerFooter } from './PriceDrawerFooter';
import { matchesRateSearch } from './rate-display';
import { matchesTier, offTierHotels, referenceTiers, tierCounts } from './star-filter';
import { RatePickerTable } from './RatePickerTable';
import { TypeChips } from './TypeChips';

type View = 'list' | 'compare' | 'manual';

/** Thân ngăn Kho giá: chip ngữ cảnh · "Chỉ còn hiệu lực" · tìm · chip loại · bảng chọn · chân dính. */
export function PriceDrawerBody({
  quote,
  dayNo: initialDay,
  initialType,
  regionName,
  segmentName,
  ...props
}: PriceDrawerProps) {
  // #175: đổi ngày ngay trong ngăn, không phải đóng ngăn chọn lại.
  const days = quote.itinerary.filter((d) => d.dayNo > 0);
  const [dayNo, setDayNo] = useState(initialDay);
  const day = quote.itinerary.find((d) => d.dayNo === dayNo);
  const useDate = addDays(quote.departureDate, dayNo - 1);
  const [view, setView] = useState<View>('list');
  const [scoped, setScoped] = useState(true);
  const [onlyValid, setOnlyValid] = useState(true);
  const [search, setSearch] = useState('');
  const [type, setType] = useState<ServiceType | 'all'>(initialType ?? 'all');
  const [selected, setSelected] = useState<RateEntry[]>([]);
  // #175: lọc khách sạn theo hạng sao; null = chưa chạm → mặc định theo hạng KS đã có trong báo giá.
  const [tierPick, setTierPick] = useState<Set<Id | 'none'> | null>(null);
  const [busy, setBusy] = useState(false);

  const query = {
    useDate,
    onlyValid,
    regionId: scoped ? day?.regionId : undefined,
    // Báo giá thật: lọc sẵn theo khu vực của ngày (UC-T04).
    administrativeAreaId: scoped && day?.areaId ? String(day.areaId) : undefined,
    segmentId: scoped ? quote.segmentId : undefined,
  };
  const mockRates = useRateSearch(query, !quote.apiDetail);
  const apiRates = useApiQuotationRates(query, !!quote.apiDetail);
  const rates = quote.apiDetail ? apiRates : mockRates;
  const tiers = new Map((useStarTiers().data ?? []).map((t) => [t.id, t.name]));
  const catalog = useRateCatalog();
  const found = useMemo(
    () => (rates.data ?? []).filter((e) => matchesRateSearch(e, search)),
    [rates.data, search],
  );
  const reference = useMemo(
    () => referenceTiers(quote.items, dayNo, rates.data ?? []),
    [quote.items, dayNo, rates.data],
  );
  const tierFilter = tierPick ?? new Set<Id | 'none'>(reference);
  const hotelTiers = tierCounts(found).sort((a, b) =>
    String(tiers.get(a.id as Id) ?? 'zz').localeCompare(String(tiers.get(b.id as Id) ?? 'zz')),
  );
  const visible = found.filter(
    (e) => (type === 'all' || e.serviceType === type) && matchesTier(e, tierFilter),
  );
  const offTier = offTierHotels(selected, reference);
  const toggleTier = (id: Id | 'none') =>
    setTierPick(() => {
      const next = new Set(tierFilter);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  // Giá thực theo ngữ cảnh của báo giá: ngày dùng của ngày đang thêm, số đêm còn lại, số khách, phân khúc.
  const effectiveContext = quote.apiDetail
    ? {
        startDate: useDate,
        nights: Math.max(1, quote.nights - (dayNo - 1)),
        payingGuestCount: Math.max(1, quote.pax),
        segmentId: quote.segmentId,
      }
    : null;
  const effectiveQuery = useEffectiveRates(
    useMemo(() => visible.map((e) => e.cellId), [visible]),
    effectiveContext,
  );
  const effective = effectiveContext
    ? { map: effectiveQuery.data ?? new Map<Id, never>(), loading: effectiveQuery.isFetching }
    : undefined;

  const dayHotelOptions = new Set(
    quote.items.filter((i) => i.dayNo === dayNo && i.serviceType === 'hotel').map(optionOf),
  ).size;
  const newHotels = selected.filter((e) => e.serviceType === 'hotel').length;
  const tooManyHotels = dayHotelOptions + newHotels > 3;

  const toggle = (cellId: Id) =>
    setSelected((cur) => {
      if (cur.some((e) => e.cellId === cellId)) return cur.filter((e) => e.cellId !== cellId);
      const entry = rates.data?.find((e) => e.cellId === cellId);
      return entry ? [...cur, entry] : cur;
    });

  const add = async () => {
    setBusy(true);
    const ids = await props.onAddRates(
      dayNo,
      selected.map((e) => e.cellId),
    );
    setBusy(false);
    if (ids.length) props.onAdded(ids);
  };

  if (view === 'manual') {
    return (
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <ManualItemForm
          dayNo={dayNo}
          showOption={!quote.apiDetail}
          persons={quote.pax + quote.groupFoc}
          onBack={() => setView('list')}
          onSubmit={async (input) => {
            const ids = await props.onAddManual(input);
            if (ids.length) props.onAdded(ids);
          }}
        />
      </div>
    );
  }

  // Ngày đã có ô chọn riêng; chip chỉ còn khu vực · ngày dùng · phân khúc.
  const context = [
    scoped && (day?.areaName ?? regionName),
    formatDate(useDate),
    scoped && segmentName,
  ].filter(Boolean);

  return (
    <>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
        {view === 'compare' ? (
          <>
            <Button variant="ghost" size="sm" className="self-start" onClick={() => setView('list')}>
              <ArrowLeft aria-hidden /> Quay lại
            </Button>
            <RateCompareTable
              entries={selected}
              segmentName={catalog.segmentName}
              starTierName={catalog.starTierName}
              exchangeRate={quote.exchangeRate}
              onRemove={(id) => {
                toggle(id);
                if (selected.length <= 2) setView('list');
              }}
            />
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={String(dayNo)}
                onValueChange={(v) => {
                  setDayNo(Number(v));
                  setSelected([]);
                  setTierPick(null);
                }}
              >
                <SelectTrigger size="sm" className="h-7 w-auto min-w-36" aria-label="Thêm vào ngày">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {days.map((d) => (
                    <SelectItem key={d.dayNo} value={String(d.dayNo)}>
                      Ngày {d.dayNo} · {formatDate(addDays(quote.departureDate, d.dayNo - 1)).slice(0, 5)}
                      {d.title ? ` · ${d.title}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-rule bg-sheet-2 pr-1 pl-2 text-table">
                <CalendarDays aria-hidden className="size-3.5 text-ink-3" />
                {context.join(' · ')}
                {scoped ? (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setScoped(false)}
                    aria-label="Bỏ lọc theo khu vực và phân khúc"
                  >
                    <X aria-hidden />
                  </Button>
                ) : (
                  <Button variant="link" size="xs" onClick={() => setScoped(true)}>
                    Lọc lại theo ngày
                  </Button>
                )}
              </span>
              <label className="ml-auto inline-flex items-center gap-2 text-table text-ink-2">
                Chỉ còn hiệu lực
                <Switch checked={onlyValid} onCheckedChange={setOnlyValid} />
              </label>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-3"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm dịch vụ, nhà cung cấp…"
                  aria-label="Tìm dịch vụ, nhà cung cấp"
                  className="pl-8"
                />
              </div>
              <Button variant="ghost" onClick={() => setView('manual')}>
                <PenLine aria-hidden /> Nhập tay
              </Button>
            </div>
            <TypeChips entries={found} value={type} onChange={setType} />
            {(type === 'hotel' || type === 'all') && hotelTiers.length > 0 && (
              <div
                role="group"
                aria-label="Lọc khách sạn theo hạng sao"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span className="text-caption text-ink-3">Hạng khách sạn</span>
                {hotelTiers.map((t) => {
                  const active = tierFilter.has(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleTier(t.id)}
                      className={cn(
                        'h-7 rounded-sm border px-2.5 text-table focus-visible:outline-2 focus-visible:outline-ring',
                        active
                          ? 'border-primary bg-primary-wash font-semibold text-primary-ink'
                          : 'border-rule-strong bg-sheet text-ink-2 hover:bg-sheet-2',
                      )}
                    >
                      {t.id === 'none' ? 'Chưa xếp hạng' : (tiers.get(t.id) ?? 'Hạng khác')} ·{' '}
                      <span className="num">{t.count}</span>
                    </button>
                  );
                })}
                {tierFilter.size > 0 && (
                  <Button variant="link" size="xs" onClick={() => setTierPick(new Set())}>
                    Mọi hạng
                  </Button>
                )}
                {tierPick === null && reference.size > 0 && (
                  <span className="text-caption text-ink-3">
                    Mặc định theo hạng khách sạn đã có trong báo giá.
                  </span>
                )}
              </div>
            )}
            {offTier.length > 0 && (
              <Banner
                variant="warning"
                title="Khách sạn khác hạng với khách sạn đã có"
                detail={`${offTier.map((e) => `${e.supplierName} (${(e.starTierId && tiers.get(e.starTierId)) || 'chưa xếp hạng'})`).join(', ')} không cùng hạng ${[...reference].map((id) => tiers.get(id) ?? id).join(', ')}. Các phương án nên dùng khách sạn đồng cấp để khách so sánh công bằng.`}
              />
            )}
            {rates.error && (
              <Banner variant="danger" title="Chưa tải được Kho giá" detail={rates.error.message} />
            )}
            <RatePickerTable
              entries={visible}
              isLoading={rates.isLoading}
              exchangeRate={quote.exchangeRate}
              tiers={tiers}
              selected={selected.map((e) => e.cellId)}
              effective={effective}
              onToggle={toggle}
              onRelax={scoped ? () => setScoped(false) : onlyValid ? () => setOnlyValid(false) : undefined}
            />
            <ul className="flex flex-col gap-1 text-caption text-ink-3">
              <li className="flex gap-1.5">
                <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                {quote.apiDetail
                  ? 'Giá nguồn được lưu theo dòng dịch vụ. Kiểm tra đơn vị, số lần và giá bán sau khi thêm.'
                  : 'Phụ thu theo quy tắc (cuối tuần, mùa…) tự sinh dòng điều chỉnh sau khi thêm.'}
              </li>
              <li className="flex gap-1.5">
                <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                {quote.apiDetail
                  ? 'Dịch vụ mới vào phương án đang mở (hoặc mọi phương án, theo lựa chọn trên thanh phương án).'
                  : 'Chọn từ 2 khách sạn cho cùng đêm → mỗi khách sạn thành một phương án (A, B…).'}
              </li>
            </ul>
          </>
        )}
      </div>
      <PriceDrawerFooter
        dayNo={dayNo}
        selected={selected}
        busy={busy}
        tooManyHotels={tooManyHotels}
        comparing={view === 'compare'}
        onCompare={() => setView('compare')}
        onAdd={add}
      />
    </>
  );
}
