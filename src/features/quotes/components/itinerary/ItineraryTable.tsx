import { ChevronsDownUp, ChevronsUpDown, Plus, TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import type { Id, ServiceType } from '@/types/common';
import type { Quotation, QuotationDay } from '../../services/quotation.types';
import { artForDay } from '@/lib/places';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { profitOnCostPct } from '../../utils/pricing';
import { formatMarginPct } from '../../utils/margin-format';
import { ItineraryDayBlock } from './ItineraryDayBlock';
import type { RowHandlers } from './ItineraryRow';
import { ITINERARY_COLUMNS } from './item-meta';
import { formatNumber, formatPercent } from '@/lib/format';
import { needsLodging, nightsConfigured } from '../../utils/lodging-night';
import { includedDayMeals } from '../../utils/day-meals';
import styles from './QuotationTable.module.css';

interface ItineraryTableProps extends RowHandlers {
  quote: Quotation;
  calculation: QuotationCalculation;
  editable: boolean;
  floorPct: number | null;
  selectedDay: number;
  collapsed: Set<number>;
  highlightId: Id | null;
  regionNames: Map<Id, string>;
  onSelectDay: (dayNo: number) => void;
  onToggleDay: (dayNo: number) => void;
  onToggleAll: () => void;
  onAdd: (dayNo: number, type?: ServiceType) => void;
  onEditDay: (day: QuotationDay) => void;
  onAddDay: () => void;
}

const HEAD = 'h-row bg-sheet-2 px-2 text-label tracking-[0.06em] text-ink-3 uppercase';

/** Lịch trình & dịch vụ: các ngày (dải điểm đến + dòng) và dòng tổng gạch đôi. */
export function ItineraryTable(props: ItineraryTableProps) {
  const { quote, calculation, editable, collapsed } = props;
  const calcs = new Map(calculation.items.map((c) => [c.itemId, c]));
  // Số đêm theo từng ngày (UC-T04). Tour cũ chưa nhập số đêm nào thì dùng quy tắc cũ: mọi ngày trừ ngày cuối.
  const diningPriceIds = new Map<number, number>();
  for (const item of quote.apiDetail?.items ?? []) {
    if (item.servicePriceId != null) diningPriceIds.set(item.id, item.servicePriceId);
  }
  const configured = nightsConfigured(quote.itinerary);
  const persons = quote.pax + quote.groupFoc;
  const includedCount = calculation.items.filter((c) => c.included).length;
  // UC-T03: bữa ăn từng ngày theo đúng các dòng đang tính (như bản gửi khách).
  const apiIdOf = new Map(quote.items.map((i) => [i.id, i.apiItemId]));
  const mealsOf = includedDayMeals(
    quote.apiDetail?.items,
    new Set(
      calculation.items
        .filter((c) => c.included)
        .map((c) => apiIdOf.get(c.itemId))
        .filter((id): id is number => id !== undefined),
    ),
  );
  const allCollapsed = quote.itinerary.every((d) => collapsed.has(d.dayNo));
  const t = calculation.totals;
  // E1-06: tổng phụ thu phòng đơn của các dòng lưu trú đang cộng vào tổng (đã nằm trong tổng bán/vốn).
  const singleTotal = calculation.items
    .filter((c) => c.included)
    .reduce((sum, c) => sum + (c.singleSupplement?.totalUsd ?? 0), 0);
  const guests = `${persons} khách (${quote.pax} + ${quote.groupFoc} FOC)`;

  return (
    <section aria-labelledby="itinerary-title" className={styles.section}>
      <div className={styles.toolbar}>
        <div className="min-w-0 flex-1">
          <h2 id="itinerary-title" className="mb-1 font-serif text-section text-ink">
            Lịch trình &amp; dịch vụ
          </h2>
          <p className="text-caption text-ink-3">
            {quote.days} ngày · {includedCount} dịch vụ · US$ · {guests}
          </p>
        </div>
        <Button variant="outline" onClick={props.onToggleAll}>
          {allCollapsed ? <ChevronsUpDown aria-hidden /> : <ChevronsDownUp aria-hidden />}
          {allCollapsed ? 'Mở tất cả ngày' : 'Thu gọn tất cả'}
        </Button>
        {editable && (
          <Button
            variant="outline"
            className={styles.addService}
            onClick={() => props.onAdd(props.selectedDay)}
          >
            <Plus aria-hidden /> Thêm dịch vụ
          </Button>
        )}
      </div>

      {/* Cột số gọn để bảng vừa cột trái ở 1280px (cạnh panel tổng 340px) — không cuộn ngang mất "Thành tiền". */}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className="sr-only">Lịch trình theo ngày, đơn vị US$</caption>
          <colgroup>
            <col className={styles.serviceColumn} />
            <col className={styles.quantityColumn} />
            <col className={styles.focColumn} />
            <col className={styles.markupColumn} />
            <col className={styles.unitColumn} />
            <col className={styles.costAmountColumn} />
            <col className={styles.unitColumn} />
            <col className={styles.amountColumn} />
            <col className={styles.notesColumn} />
            <col className={styles.menuColumn} />
          </colgroup>
          <thead className="border-b border-rule-strong">
            <tr>
              <th scope="col" className={HEAD}>
                Dịch vụ / NCC
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                SL
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                FOC NCC
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Markup (%)
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Giá vốn/đv
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Thành tiền vốn
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Giá bán/đv
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Thành tiền
              </th>
              <th scope="col" className={`${HEAD} text-left`}>
                Ghi chú / Cảnh báo
              </th>
              <th scope="col" className={HEAD}>
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          {quote.itinerary.map((day) => {
            const region = day.regionId ? props.regionNames.get(day.regionId) : undefined;
            return (
              <ItineraryDayBlock
                key={day.dayNo}
                {...props}
                day={day}
                departureDate={quote.departureDate}
                lodging={
                  needsLodging(day, configured, quote.nights) &&
                  !(
                    quote.apiDetail &&
                    quote.items.some(
                      (item) =>
                        item.serviceType === 'hotel' &&
                        item.dayNo < day.dayNo &&
                        item.dayNo + (item.nights ?? 1) > day.dayNo &&
                        calcs.get(item.id)?.included,
                    )
                  )
                }
                meals={mealsOf?.(day.dayNo) ?? null}
                items={quote.items.filter((i) => i.dayNo === day.dayNo)}
                calcs={calcs}
                diningPriceIds={diningPriceIds}
                days={quote.itinerary}
                art={artForDay(day.title, region)}
                selected={props.selectedDay === day.dayNo}
                expanded={!collapsed.has(day.dayNo)}
                onToggle={() => props.onToggleDay(day.dayNo)}
                onSelectDay={() => props.onSelectDay(day.dayNo)}
                onEditDay={() => props.onEditDay(day)}
                onAdd={(type) => props.onAdd(day.dayNo, type)}
              />
            );
          })}
          <tfoot>
            {editable && (
              <tr className="border-b border-rule">
                <td colSpan={ITINERARY_COLUMNS} className={styles.addDay}>
                  <Button variant="ghost" size="sm" onClick={props.onAddDay}>
                    <Plus aria-hidden /> Thêm ngày
                  </Button>
                </td>
              </tr>
            )}
            <tr className="totals-row">
              <td className="px-3 py-2.5">
                Tổng cộng{' '}
                <span>
                  · {includedCount} dịch vụ · {guests}
                </span>
              </td>
              <td className="px-2 text-ink-3">—</td>
              <td className="px-2 text-ink-3">—</td>
              <td className="px-2 text-ink-3">—</td>
              <td className="px-2 text-ink-3">—</td>
              <td className="px-2 text-right">
                <MoneyText
                  value={t.totalCostUsd}
                  currency="USD"
                  hideSymbol
                  className="font-semibold text-ink-2"
                />
              </td>
              <td className="px-2 text-ink-3">—</td>
              <td className="px-2 text-right">
                <MoneyText
                  value={t.totalRevenueUsd}
                  currency="USD"
                  hideSymbol
                  className="font-serif text-section"
                />
              </td>
              <td className="px-3 text-caption font-normal">
                <span className="block text-ink-2" title="Lãi gộp = Tổng bán − Tổng vốn">
                  Lãi gộp {formatNumber(t.grossMarginUsd, 2)}
                </span>
                <span
                  className={
                    calculation.floorGapPerPaxUsd !== null
                      ? 'flex items-center gap-1 text-gold-ink'
                      : 'block text-ink-2'
                  }
                  title="Biên lãi gộp = Lãi gộp ÷ Tổng bán × 100 (so với sàn lãi gộp)"
                >
                  {calculation.floorGapPerPaxUsd !== null && (
                    <TriangleAlert aria-hidden className="size-3.5" />
                  )}
                  Biên lãi gộp {formatMarginPct(t.marginPct, props.floorPct)}
                  {calculation.floorGapPerPaxUsd !== null && props.floorPct !== null
                    ? ` — dưới sàn ${formatPercent(props.floorPct, 0)}`
                    : ''}
                </span>
                <span className="block text-ink-2" title="% lãi trên vốn = Lãi gộp ÷ Tổng vốn × 100">
                  % lãi trên vốn {formatPercent(profitOnCostPct(t))}
                </span>
                {singleTotal > 0 && (
                  <span className="block text-ink-2">
                    Gồm phụ thu phòng đơn {formatNumber(singleTotal, 2)}
                  </span>
                )}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <p className={styles.help}>
        {editable
          ? 'Markup (%) sửa theo từng dòng · Giá bán = Giá vốn × (1 + Markup / 100)'
          : 'Báo giá chỉ đọc'}
      </p>
    </section>
  );
}
