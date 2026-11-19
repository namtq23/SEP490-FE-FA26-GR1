import { UtensilsCrossed } from 'lucide-react';
import type { Currency, Id } from '@/types/common';
import type { RestaurantMeal, ServiceItem } from '@/features/suppliers/services/service-item.types';
import { MEAL_TYPE_LABELS } from '@/features/suppliers/services/service-item.types';
import type { PriceCell } from '../../services/price-sheet.types';
import { netPrice } from '../../utils/cell-price';
import { moneyLabel } from '../../utils/cell-display';
import { ALL_MARKETS_SEGMENT_ID } from '../../utils/all-markets';

/**
 * "Suất ăn gồm gì" — khuôn giống tờ MENU của nhà hàng: mỗi suất một cột, đầu cột là giá/pax đang
 * nhập ở ma trận, dưới là danh sách món đánh số. Dữ liệu lấy từ `menu_items` (JSON một cột ở BE),
 * nên bảng này chỉ xem: sửa món ở tab Dịch vụ của NCC, sửa giá ở ma trận phía trên.
 */
export interface MenuSetsPanelProps {
  items: ServiceItem[];
  currency: Currency;
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
  /** Nhà hàng kèm địa chỉ — in dưới tiêu đề như đầu tờ menu. */
  restaurantName?: string;
  restaurantAddress?: string;
}

const paxLabel = (meal: RestaurantMeal): string | null => {
  const menu = meal.menuItems;
  const min = menu?.minPax ?? meal.minimumGuests ?? null;
  const max = menu?.maxPax ?? null;
  if (min != null && max != null) return `${min}–${max} khách`;
  if (min != null) return `từ ${min} khách`;
  if (max != null) return `đến ${max} khách`;
  return null;
};

export function MenuSetsPanel(p: MenuSetsPanelProps) {
  const meals = p.items.filter((i): i is RestaurantMeal => i.type === 'restaurant');
  if (meals.length === 0) return null;
  return (
    <section className="rounded-xl border border-rule bg-sheet shadow-card">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-3 py-2">
        <h2 className="inline-flex items-center gap-2 text-label text-ink-2">
          <UtensilsCrossed aria-hidden className="size-3.5 text-ink-3" />
          Suất ăn gồm gì
        </h2>
        <p className="text-caption text-ink-3">
          {[p.restaurantName, p.restaurantAddress].filter(Boolean).join(' · ') ||
            'Món ăn sửa ở tab Dịch vụ của nhà cung cấp'}
        </p>
      </header>
      <div className="grid gap-px overflow-x-auto bg-rule sm:grid-cols-2 lg:grid-cols-3">
        {meals.map((meal) => {
          const price = netPrice(p.cellAt(meal.id, ALL_MARKETS_SEGMENT_ID));
          const pax = paxLabel(meal);
          const dishes = meal.menuItems?.items ?? [];
          return (
            <article key={meal.id} className="flex min-w-56 flex-col gap-2 bg-sheet px-3 py-3">
              <div className="flex flex-col items-center gap-0.5 border-b border-rule pb-2 text-center">
                <h3 className="text-body font-semibold text-ink">{meal.name}</h3>
                <p className="font-serif text-figure text-primary-ink tabular-nums">
                  {price === null ? (
                    <span className="font-sans text-caption text-ink-3">Chưa có giá</span>
                  ) : (
                    `${moneyLabel(price, p.currency)}/pax`
                  )}
                </p>
                <p className="text-caption text-ink-3">
                  {[MEAL_TYPE_LABELS[meal.mealType], pax].filter(Boolean).join(' · ')}
                </p>
              </div>
              {dishes.length ? (
                <ol className="flex flex-col gap-1 text-table text-ink-2">
                  {dishes.map((dish, i) => (
                    <li key={`${dish.name}-${i}`} className="flex gap-2">
                      <span className="w-5 shrink-0 text-right text-ink-3 tabular-nums">{i + 1}.</span>
                      <span>
                        {dish.name}
                        {dish.note && <span className="text-caption text-ink-3"> ({dish.note})</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-caption text-ink-3">
                  Chưa nhập món — thêm ở tab Dịch vụ của nhà cung cấp.
                </p>
              )}
              {meal.menuContent && (
                <p className="border-t border-rule pt-2 text-caption text-ink-3">{meal.menuContent}</p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
