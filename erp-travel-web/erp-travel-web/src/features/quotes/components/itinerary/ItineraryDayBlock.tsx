import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/dates';
import { formatDayMonth } from '@/lib/format';
import type { Id, ServiceType } from '@/types/common';
import type { QuotationDay, QuotationItem } from '../../services/quotation.types';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { groupSlots, optionOf } from '../../utils/tour-options';
import type { ItemCalc } from '../../utils/pricing.types';
import type { ArtKey } from '@/lib/places';
import { DayBand } from './DayBand';
import { ITINERARY_COLUMNS, SERVICE_ICONS } from './item-meta';
import { ItineraryRow, type RowHandlers } from './ItineraryRow';

interface ItineraryDayBlockProps extends RowHandlers {
  day: QuotationDay;
  departureDate: string;
  /** Đêm lưu trú (Ngày ≤ số đêm) → nhắc thêm khách sạn khi trống. */
  lodging: boolean;
  items: QuotationItem[];
  calcs: Map<Id, ItemCalc>;
  days: QuotationDay[];
  art: ArtKey;
  editable: boolean;
  selected: boolean;
  expanded: boolean;
  highlightId: Id | null;
  onToggle: () => void;
  onSelectDay: () => void;
  onEditDay: () => void;
  onAdd: (type?: ServiceType) => void;
}

/** Nhóm lựa chọn của ngày: KS cuối, theo thứ tự thêm; trong nhóm theo phương án A/B/C. */
function daySlots(items: QuotationItem[]): QuotationItem[][] {
  const rank = (m: QuotationItem[]) =>
    (m[0].serviceType === 'hotel' ? 1e6 : 0) + Math.min(...m.map((i) => i.sortOrder));
  return [...groupSlots(items).values()]
    .sort((a, b) => rank(a) - rank(b))
    .map((m) => [...m].sort((a, b) => optionOf(a).localeCompare(optionOf(b)) || a.sortOrder - b.sortOrder));
}

/** Một ngày lịch trình: dải điểm đến + các dòng; nhóm có lựa chọn khác nhau giữa phương án → khối A/B/C. */
export function ItineraryDayBlock(props: ItineraryDayBlockProps) {
  const { day, items, calcs, editable, expanded, highlightId } = props;
  const slots = daySlots(items);
  const sorted = slots.flat();
  const hotels = sorted.filter((i) => i.serviceType === 'hotel');
  const included = sorted.map((i) => calcs.get(i.id)).filter((c): c is ItemCalc => !!c?.included);
  const cost = included.reduce(
    (s, c) =>
      s + c.subtotalCostUsd + c.adjustments.filter((a) => a.enabled).reduce((t, a) => t + a.totalUsd, 0),
    0,
  );
  const revenue = included.reduce((s, c) => s + c.subtotalUsd, 0);
  const date = addDays(props.departureDate, day.dayNo - 1);
  const contentId = `day-${day.dayNo}-rows`;

  const row = (item: QuotationItem, asOption = false) => {
    const calc = calcs.get(item.id);
    return calc ? (
      <ItineraryRow
        key={item.id}
        {...props}
        item={item}
        calc={calc}
        asOption={asOption}
        highlighted={highlightId === item.id}
      />
    ) : null;
  };

  return (
    <tbody id={contentId}>
      <tr>
        <td colSpan={ITINERARY_COLUMNS} className="p-0">
          <DayBand
            dayNo={day.dayNo}
            title={day.title}
            date={date}
            serviceCount={included.length}
            costUsd={cost}
            revenueUsd={revenue}
            art={props.art}
            selected={props.selected}
            expanded={expanded}
            editable={editable}
            contentId={contentId}
            onToggle={props.onToggle}
            onSelect={props.onSelectDay}
            onEdit={props.onEditDay}
          />
        </td>
      </tr>
      {expanded && (
        <>
          {slots.map((members) => {
            const count = new Set(members.map(optionOf)).size;
            if (count < 2) return members.map((i) => row(i));
            const Icon = SERVICE_ICONS[members[0].serviceType];
            return [
              <tr
                key={`slot-${members[0].id}`}
                className="h-row-dense border-b border-rule bg-sheet text-caption text-ink-2"
              >
                <td className="pl-3 text-center">
                  <Icon aria-hidden className="mx-auto size-4 text-ink-3" strokeWidth={1.5} />
                </td>
                <td colSpan={ITINERARY_COLUMNS - 1} className="py-1">
                  <span className="font-semibold text-ink">
                    {SERVICE_TYPE_LABELS[members[0].serviceType]} · {count} phương án
                  </span>{' '}
                  — phương án được chọn vào tổng
                </td>
              </tr>,
              ...members.map((i) => row(i, true)),
            ];
          })}
          {props.lodging && hotels.length === 0 && editable && (
            <tr className="h-row border-b border-rule">
              <td />
              <td colSpan={ITINERARY_COLUMNS - 1} className="py-1.5 pr-3">
                <div className="flex items-center gap-3 rounded-sm border border-dashed border-rule-strong px-3 py-1.5 text-caption text-ink-2">
                  Chưa có khách sạn cho đêm {formatDayMonth(date)} — chọn từ 2 khách sạn để tạo phương án (A,
                  B…)
                  <Button variant="ghost" size="xs" className="ml-auto" onClick={() => props.onAdd('hotel')}>
                    <Plus aria-hidden /> Thêm khách sạn
                  </Button>
                </div>
              </td>
            </tr>
          )}
          {items.length === 0 && !(props.lodging && editable) && (
            <tr className="h-row border-b border-rule">
              <td />
              <td colSpan={ITINERARY_COLUMNS - 1} className="py-2 text-caption text-ink-3">
                Chưa có dịch vụ cho ngày này.
                {editable && (
                  <Button variant="link" size="xs" className="ml-2" onClick={() => props.onAdd()}>
                    Thêm dịch vụ
                  </Button>
                )}
              </td>
            </tr>
          )}
        </>
      )}
    </tbody>
  );
}
