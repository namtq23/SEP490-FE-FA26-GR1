import { ChevronRight, SearchX } from 'lucide-react';
import { Fragment, useState, type MouseEvent } from 'react';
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
import { MEAL_TYPE_LABELS, type MealType } from '@/features/suppliers/services/service-item.types';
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

/** Bữa · khách tối thiểu · nội dung menu — cùng dữ liệu tab Dịch vụ của NCC nhà hàng. */
type Menu = NonNullable<RateEntry['menu']>;

/** Tên set (bỏ phần "Nhà hàng – " BE ghép) · bữa · khách tối thiểu. */
function MenuHeadline({ menu, serviceName }: { menu: Menu; serviceName?: string }) {
  const meal = menu.mealType ? MEAL_TYPE_LABELS[menu.mealType.toLowerCase() as MealType] : undefined;
  const facts = [meal, menu.minimumGuests ? `Tối thiểu ${menu.minimumGuests} khách` : undefined].filter(
    Boolean,
  );
  const cut = serviceName?.indexOf(' – ') ?? -1;
  const menuName = cut >= 0 ? serviceName?.slice(cut + 3) : serviceName;
  return (
    <>
      {menuName && <span className="truncate font-semibold text-ink">{menuName}</span>}
      {facts.length > 0 && <span className="truncate text-ink-3">{facts.join(' · ')}</span>}
    </>
  );
}

function MenuContent({ menu }: { menu: Menu }) {
  return (
    <span className="line-clamp-2 whitespace-normal text-ink-2" title={menu.content ?? undefined}>
      {menu.content || 'Chưa nhập nội dung menu.'}
    </span>
  );
}

/** Suất ăn không nằm trong nhóm: tên set, bữa, khách tối thiểu và menu ở một dòng phụ. */
function MenuSummary({ menu, serviceName }: { menu: Menu; serviceName?: string }) {
  return (
    <>
      <span className="flex flex-wrap gap-x-2">
        <MenuHeadline menu={menu} serviceName={serviceName} />
      </span>
      <MenuContent menu={menu} />
    </>
  );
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
  // Nhóm nhà hàng mặc định đóng; mở để xem và tích set.
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set());
  const toggleGroup = (key: string) =>
    setOpenGroups((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const columns = effective ? 7 : 6;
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
        {rowsOf(entries).map((row) => {
          if (row.kind === 'group') {
            const open = openGroups.has(row.key);
            const picked = row.sets.filter((e) => selected.includes(e.cellId)).length;
            const nets = row.sets.map((e) => e.net);
            const [min, max] = [Math.min(...nets), Math.max(...nets)];
            const currency = row.sets[0].currency;
            return (
              <Fragment key={row.key}>
                <tr className={cn('border-b border-rule', picked ? 'bg-primary-wash' : 'hover:bg-sheet-2')}>
                  <td colSpan={columns} className="p-0">
                    {/* Nhà hàng = một dòng; bấm mới hiện các set để tích chọn. */}
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => toggleGroup(row.key)}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-left"
                    >
                      <ChevronRight
                        aria-hidden="true"
                        className={cn('size-4 shrink-0 text-ink-3 transition-transform', open && 'rotate-90')}
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-semibold text-ink">{row.restaurant}</span>
                        <span className="truncate text-ink-3">{row.sets[0].supplierName}</span>
                      </span>
                      <span className="shrink-0 text-right text-ink-2">
                        {row.sets.length} set · <MoneyText value={min} currency={currency} />
                        {max !== min && (
                          <>
                            {' – '}
                            <MoneyText value={max} currency={currency} />
                          </>
                        )}
                        <span className="text-ink-3">/suất</span>
                      </span>
                      {picked > 0 && (
                        <span className="shrink-0 rounded-full bg-primary px-2 text-caption text-on-primary">
                          Đã chọn {picked}
                        </span>
                      )}
                    </button>
                  </td>
                </tr>
                {open && row.sets.map((e) => renderEntry(e, true))}
              </Fragment>
            );
          }
          return renderEntry(row.entry, false);
        })}
      </tbody>
    </table>
  );

  function renderEntry(e: RateEntry, inGroup: boolean) {
    const checked = selected.includes(e.cellId);
    const id = `rate-${e.cellId}`;
    const rowClick = (ev: MouseEvent) =>
      !(ev.target as HTMLElement).closest('button, label') && onToggle(e.cellId);
    const rowTone = checked ? 'bg-primary-wash' : 'hover:bg-sheet-2';
    return (
      <Fragment key={e.cellId}>
        <tr
          onClick={rowClick}
          className={cn('h-row-dense cursor-pointer', !e.menu && 'border-b border-rule', rowTone)}
        >
          <td className={cn('px-2', inGroup && 'pl-6')}>
            <Checkbox id={id} checked={checked} onCheckedChange={() => onToggle(e.cellId)} />
          </td>
          <td className={cn('px-2 py-1', inGroup && 'pl-4')}>
            {/* Tên dịch vụ đứng trước: nhiều dòng cùng NCC thì phân biệt theo dịch vụ, không bị cắt mất. */}
            <label
              htmlFor={id}
              className="flex min-w-0 cursor-pointer flex-col"
              title={`${e.serviceName} · ${e.supplierName}`}
            >
              {inGroup && e.menu ? (
                <MenuHeadline menu={e.menu} serviceName={e.serviceName} />
              ) : (
                <>
                  <span className="truncate font-semibold text-ink">{e.serviceName || e.supplierName}</span>
                  {e.serviceName && <span className="truncate text-ink-3">{e.supplierName}</span>}
                </>
              )}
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
        {/* Suất ăn: menu trải hết chiều ngang bảng, cột tên quá hẹp để đọc danh sách món. */}
        {e.menu && (
          <tr onClick={rowClick} className={cn('cursor-pointer border-b border-rule', rowTone)}>
            <td />
            <td colSpan={columns - 1} className={cn('px-2 pb-2', inGroup && 'pl-4')}>
              <label htmlFor={id} className="flex cursor-pointer flex-col">
                {inGroup ? (
                  <MenuContent menu={e.menu} />
                ) : (
                  <MenuSummary menu={e.menu} serviceName={e.serviceName} />
                )}
              </label>
            </td>
          </tr>
        )}
      </Fragment>
    );
  }
}

type PickerRow =
  { kind: 'entry'; entry: RateEntry } | { kind: 'group'; key: string; restaurant: string; sets: RateEntry[] };

/** Set của cùng một nhà hàng gom vào một dòng, đặt tại vị trí set đầu tiên; dịch vụ khác giữ nguyên. */
function rowsOf(entries: RateEntry[]): PickerRow[] {
  const rows: PickerRow[] = [];
  const groups = new Map<string, Extract<PickerRow, { kind: 'group' }>>();
  for (const entry of entries) {
    if (entry.serviceType !== 'restaurant' || !entry.menu) {
      rows.push({ kind: 'entry', entry });
      continue;
    }
    const restaurant = restaurantOf(entry);
    const key = `${entry.supplierId}|${restaurant}`;
    const group = groups.get(key);
    if (group) group.sets.push(entry);
    else {
      const created = { kind: 'group' as const, key, restaurant, sets: [entry] };
      groups.set(key, created);
      rows.push(created);
    }
  }
  return rows;
}

/** BE ghép "Nhà hàng – Suất ăn". */
const restaurantOf = (e: RateEntry) =>
  e.serviceName.includes(' – ') ? e.serviceName.split(' – ')[0] : e.supplierName;
