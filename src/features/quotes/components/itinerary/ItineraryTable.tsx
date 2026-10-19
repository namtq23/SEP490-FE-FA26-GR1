import { ChevronsDownUp, ChevronsUpDown, Plus } from 'lucide-react';
import { KeyboardHint } from '@/components/common/KeyboardHint';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import type { Id, ServiceType } from '@/types/common';
import type { Quotation, QuotationDay } from '../../services/quotation.types';
import { artForDay } from '@/lib/places';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { ItineraryDayBlock } from './ItineraryDayBlock';
import type { RowHandlers } from './ItineraryRow';

interface ItineraryTableProps extends RowHandlers {
  quote: Quotation;
  calculation: QuotationCalculation;
  editable: boolean;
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
  const persons = quote.pax + quote.groupFoc;
  const includedCount = calculation.items.filter((c) => c.included).length;
  const allCollapsed = quote.itinerary.every((d) => collapsed.has(d.dayNo));
  const t = calculation.totals;
  const guests = `${persons} khách (${quote.pax} + ${quote.groupFoc} FOC)`;

  return (
    <section aria-labelledby="itinerary-title" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="itinerary-title" className="sr-only">
            Lịch trình &amp; dịch vụ
          </h2>
          <p className="text-caption text-ink-3">
            {quote.days} ngày · {includedCount} dịch vụ · đơn vị US$ · {guests}
          </p>
        </div>
        <Button variant="ghost" onClick={props.onToggleAll}>
          {allCollapsed ? <ChevronsUpDown aria-hidden /> : <ChevronsDownUp aria-hidden />}
          {allCollapsed ? 'Mở tất cả ngày' : 'Thu gọn tất cả'}
        </Button>
        {editable && (
          <Button variant="outline" onClick={() => props.onAdd(props.selectedDay)}>
            <Plus aria-hidden /> Thêm dịch vụ <KeyboardHint keys={['n']} className="ml-1" />
          </Button>
        )}
      </div>

      {/* Cột số gọn để bảng vừa cột trái ở 1280px (cạnh panel tổng 340px) — không cuộn ngang mất "Thành tiền". */}
      <div className="overflow-x-auto rounded-md border border-rule bg-sheet">
        <table className="w-full min-w-[600px] table-fixed border-collapse">
          <caption className="sr-only">Lịch trình theo ngày, đơn vị US$</caption>
          <colgroup>
            <col className="w-10" />
            <col />
            <col className="w-12" />
            <col className="w-14" />
            <col className="w-20" />
            <col className="w-22" />
            <col className="w-28" />
            <col className="w-9" />
          </colgroup>
          <thead className="border-b border-rule-strong">
            <tr>
              <th scope="col" colSpan={2} className={`${HEAD} pl-12 text-left`}>
                Dịch vụ / NCC
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                SL
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                FOC NCC
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Vốn/đv
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Bán/đv
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Thành tiền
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
                lodging={day.dayNo <= quote.nights}
                items={quote.items.filter((i) => i.dayNo === day.dayNo)}
                calcs={calcs}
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
                <td colSpan={8} className="px-3 py-1.5">
                  <Button variant="ghost" size="sm" onClick={props.onAddDay}>
                    <Plus aria-hidden /> Thêm ngày
                  </Button>
                </td>
              </tr>
            )}
            <tr className="totals-row">
              <td />
              <td colSpan={3} className="py-2.5">
                Tổng cộng{' '}
                <span className="ml-2 text-caption font-normal text-ink-3">
                  {includedCount} dịch vụ · {guests}
                </span>
              </td>
              <td colSpan={2} className="px-2 text-right text-caption font-normal text-ink-3">
                vốn{' '}
                <span className="text-body">
                  <MoneyText
                    value={t.totalCostUsd}
                    currency="USD"
                    hideSymbol
                    className="font-semibold text-ink-2"
                  />
                </span>
              </td>
              <td className="px-2 text-right">
                <MoneyText
                  value={t.totalRevenueUsd}
                  currency="USD"
                  hideSymbol
                  className="font-serif text-section"
                />
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-caption text-ink-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {editable && (
            <span>
              <KeyboardHint keys={['n']} /> thêm dịch vụ vào ngày đang chọn
            </span>
          )}
          <span>
            <KeyboardHint keys={['[']} /> <KeyboardHint keys={[']']} /> chuyển ngày
          </span>
          {editable && (
            <span>
              <KeyboardHint keys={['Ctrl', 'S']} /> lưu nháp
            </span>
          )}
        </p>
        <p>{editable ? 'SL, FOC NCC, Bán/đv sửa tại chỗ · Vốn/đv chỉ đọc' : 'Chỉ đọc'}</p>
      </div>
    </section>
  );
}
