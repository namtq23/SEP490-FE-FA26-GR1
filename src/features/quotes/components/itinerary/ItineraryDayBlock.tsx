import { useState } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { Pencil, Plus } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import { FormSection, WorkspaceForm } from '../api-view/WorkspaceForm';
import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/dates';
import { formatDayMonth } from '@/lib/format';
import type { Id, ServiceType } from '@/types/common';
import type { QuotationDay, QuotationItem } from '../../services/quotation.types';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { groupSlots, optionOf } from '../../utils/tour-options';
import type { ItemCalc } from '../../utils/pricing.types';
import type { ArtKey } from '@/lib/places';
import { dayPlace } from '../../utils/day-place';
import type { Meal } from '@/features/tours/utils/meals';
import { DayBand } from './DayBand';
import { ITINERARY_COLUMNS, lineCostUsd } from './item-meta';
import styles from './QuotationTable.module.css';
import { ItineraryRow, type RowHandlers } from './ItineraryRow';

interface ItineraryDayBlockProps extends RowHandlers {
  day: QuotationDay;
  departureDate: string;
  /** Đêm lưu trú (Ngày ≤ số đêm) → nhắc thêm khách sạn khi trống. */
  lodging: boolean;
  /** Bữa ăn đã có trong ngày (UC-T03); null = không hiện. */
  meals?: readonly Meal[] | null;
  items: QuotationItem[];
  diningPriceIds?: ReadonlyMap<number, number>;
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
  const [openMeals, setOpenMeals] = useState<Set<Id>>(() => new Set());
  const [detailGroupId, setDetailGroupId] = useState<Id | null>(null);
  const mealGroups = new Map<string, QuotationItem[]>();
  for (const members of slots) {
    if (members.length !== 1) continue;
    const [item] = members;
    const calc = calcs.get(item.id);
    const priceId = item.apiItemId && props.diningPriceIds?.get(item.apiItemId);
    if (item.serviceType !== 'restaurant' || !priceId || !item.supplierId || !calc?.included) continue;
    const key = JSON.stringify([
      item.supplierId,
      priceId,
      item.serviceName,
      item.option,
      item.quantity,
      calc.chargeableQty,
      calc.focQty,
      calc.costUnitUsd,
      calc.adjustedCostUnitUsd,
      calc.markupPct,
      calc.quotedUnitUsd,
      calc.flags,
      calc.adjustments,
      calc.subtotalUsd / (item.apiOccurrenceCount ?? 1),
    ]);
    const group = mealGroups.get(key) ?? [];
    group.push(item);
    mealGroups.set(key, group);
  }
  const mealsByItem = new Map<Id, QuotationItem[]>();
  for (const group of mealGroups.values()) {
    if (group.length > 1) group.forEach((item) => mealsByItem.set(item.id, group));
  }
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
            place={dayPlace(day)}
            meals={props.meals}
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
            if (count < 2)
              return members.flatMap((item) => {
                const meals = mealsByItem.get(item.id);
                if (!meals) return [row(item)];
                if (meals[0].id !== item.id) return [];
                const calc = calcs.get(item.id)!;
                const mealCount = meals.reduce((total, meal) => total + (meal.apiOccurrenceCount ?? 1), 0);
                const amount = meals.reduce((total, meal) => total + calcs.get(meal.id)!.subtotalUsd, 0);
                const cost = meals.reduce((total, meal) => total + lineCostUsd(calcs.get(meal.id)!), 0);
                const expanded = openMeals.has(item.id) || meals.some((meal) => meal.id === highlightId);
                return [
                  <tr key={`meals-${item.id}`} className="border-b border-rule bg-sheet-2 text-table">
                    <td className="px-2 py-1">
                      <button
                        type="button"
                        className="block text-left hover:underline"
                        onClick={() => setDetailGroupId(item.id)}
                      >
                        {item.serviceName} · {item.supplierName}
                      </button>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        className="text-caption text-ink-3 underline-offset-2 hover:underline"
                        onClick={() =>
                          setOpenMeals((previous) => {
                            const next = new Set(previous);
                            if (next.has(item.id)) next.delete(item.id);
                            else next.add(item.id);
                            return next;
                          })
                        }
                      >
                        {expanded ? 'Thu gọn các bữa' : 'Mở rộng các bữa'}
                      </button>
                    </td>
                    <td className="px-2">
                      {item.quantity} × {mealCount}
                    </td>
                    <td className="px-2">{calc.focQty > 0 ? `${calc.focQty}/bữa` : '—'}</td>
                    <td className="px-2">{calc.markupPct.toFixed(2)} %</td>
                    <td className="px-2 text-right">
                      <MoneyText value={calc.adjustedCostUnitUsd} currency="USD" hideSymbol />
                    </td>
                    <td className="px-2 text-right">
                      <MoneyText value={cost} currency="USD" hideSymbol className="text-ink-2" />
                    </td>
                    <td className="px-2 text-right">
                      <MoneyText value={calc.quotedUnitUsd} currency="USD" hideSymbol />
                    </td>
                    <td className="px-2 text-right font-semibold">
                      <MoneyText value={amount} currency="USD" hideSymbol />
                    </td>
                    <td className="px-2 text-caption">{mealCount} bữa cùng thực đơn</td>
                    <td className="pr-2 text-center">
                      <RowMenu
                        label={`Thao tác với nhóm bữa ăn ${item.serviceName}`}
                        size="icon-xs"
                        items={[
                          {
                            key: 'detail',
                            label: 'Chi tiết dịch vụ',
                            icon: Pencil,
                            onSelect: () => setDetailGroupId(item.id),
                          },
                        ]}
                      />
                      {detailGroupId === item.id && (
                        <WorkspaceForm
                          title="Chi tiết dịch vụ"
                          description={`${item.serviceName} · ${item.supplierName}`}
                          grouped
                          pending={false}
                          close={() => setDetailGroupId(null)}
                        >
                          <FormSection title="Thông tin dịch vụ">
                            <div>
                              Ngày lịch trình{' '}
                              <strong>
                                {day.dayNo} · {day.title}
                              </strong>
                            </div>
                            <div>
                              Số lần <strong>{mealCount}</strong>
                            </div>
                            <div>
                              Tổng số suất <strong>{item.quantity * mealCount}</strong>
                            </div>
                            <div>
                              Tổng FOC nhà cung cấp <strong>{calc.focQty * mealCount}</strong>
                            </div>
                            <div>
                              Tổng số suất tính vốn <strong>{calc.chargeableQty * mealCount}</strong>
                            </div>
                          </FormSection>
                          <FormSection title="Giá và thành tiền">
                            <div>
                              Giá vốn / suất <MoneyText value={calc.adjustedCostUnitUsd} currency="USD" />
                            </div>
                            <div>
                              Markup <strong>{calc.markupPct.toFixed(2)} %</strong>
                            </div>
                            <div>
                              Giá bán / suất <MoneyText value={calc.quotedUnitUsd} currency="USD" />
                            </div>
                            <div>
                              Tổng giá vốn{' '}
                              <MoneyText
                                value={meals.reduce((total, meal) => {
                                  const line = calcs.get(meal.id)!;
                                  return (
                                    total +
                                    line.subtotalCostUsd +
                                    line.adjustments.reduce(
                                      (sum, adjustment) =>
                                        sum + (adjustment.enabled ? adjustment.totalUsd : 0),
                                      0,
                                    )
                                  );
                                }, 0)}
                                currency="USD"
                              />
                            </div>
                            <div>
                              Thành tiền <MoneyText value={amount} currency="USD" />
                            </div>
                          </FormSection>
                        </WorkspaceForm>
                      )}
                    </td>
                  </tr>,
                  ...(expanded ? meals.map((meal) => row(meal)) : []),
                ];
              });
            return [
              <tr key={`slot-${members[0].id}`} className={styles.optionHeading}>
                <td colSpan={ITINERARY_COLUMNS}>
                  <span>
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
              <td colSpan={ITINERARY_COLUMNS} className="py-1.5 pr-3">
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
              <td colSpan={ITINERARY_COLUMNS} className="py-2 text-caption text-ink-3">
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
