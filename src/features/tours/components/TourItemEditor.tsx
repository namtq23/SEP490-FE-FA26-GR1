import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowDown, ArrowUp, Trash2, Building2, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  PICKABLE_SERVICE_CATEGORIES,
  SERVICE_CATEGORIES,
  VISA_MOVED_HINT,
  isVisaCategory,
  type ServiceCategory,
  type TourItemInput,
} from '../services/tours.types';
import { changeCategory, UNIT_OPTIONS, type ItemErrors } from '../utils/tour-items';
import { dropIndex, moveItem } from '../utils/reorder';
import { MealPicker } from './MealPicker';
import s from './TourItemEditor.module.css';

export function TourItemEditor({
  items,
  onChange,
  disabled,
  onChooseResource,
  errors = [],
  lockedIds,
  reviewUnlinked = false,
}: {
  items: TourItemInput[];
  onChange: (items: TourItemInput[]) => void;
  disabled: boolean;
  onChooseResource?: (index: number) => void;
  /** Lỗi từng dòng, chỉ truyền sau lần bấm Lưu đầu tiên. */
  errors?: ItemErrors[];
  /** Dòng đang liên kết dữ liệu NCC: BE không cho đổi loại, phải đổi NCC bằng nút toà nhà. */
  lockedIds?: ReadonlySet<number>;
  reviewUnlinked?: boolean;
}) {
  const patch = (index: number, value: Partial<TourItemInput>) =>
    onChange(items.map((i, n) => (n === index ? { ...i, ...value } : i)));
  const move = (index: number, direction: number) => onChange(moveItem(items, index, index + direction));

  // Kéo thả bằng tay nắm: giữ chuột/ngón tay trên icon rồi kéo lên xuống; thứ tự đổi ngay khi
  // con trỏ qua giữa dòng bên cạnh. Dùng pointer events nên chạy cả chuột lẫn cảm ứng.
  const rows = useRef<(HTMLTableRowElement | null)[]>([]);
  const latest = useRef(items);
  latest.current = items;
  const [dragging, setDragging] = useState<number | null>(null);
  const draggingRef = useRef<number | null>(null);
  function startDrag(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = index;
    setDragging(index);
  }
  function drag(e: PointerEvent<HTMLButtonElement>) {
    const from = draggingRef.current;
    if (from === null) return;
    const mids = latest.current.map((_, i) => {
      const rect = rows.current[i]?.getBoundingClientRect();
      return rect ? rect.top + rect.height / 2 : 0;
    });
    const to = dropIndex(mids, e.clientY, from);
    if (to === from) return;
    onChange(moveItem(latest.current, from, to));
    draggingRef.current = to;
    setDragging(to);
  }
  function endDrag() {
    draggingRef.current = null;
    setDragging(null);
  }
  function keyMove(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!step || index + step < 0 || index + step >= items.length) return;
    e.preventDefault();
    move(index, step);
    // Giữ focus trên tay nắm của dòng vừa chuyển để bấm tiếp.
    requestAnimationFrame(() =>
      rows.current[index + step]?.querySelector<HTMLButtonElement>('[data-drag-handle]')?.focus(),
    );
  }
  return (
    <div className={s.wrapper}>
      <table className={s.table}>
        <thead>
          <tr>
            <th title="Giữ icon và kéo để đổi thứ tự">Kéo</th>
            <th>Loại dịch vụ</th>
            <th>Địa điểm / dịch vụ dự kiến</th>
            <th>Tính giá theo</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => {
            const error = errors[index] ?? {};
            const locked = item.id !== undefined && !item.resource && !!lockedIds?.has(item.id);
            const units = item.serviceCategory ? UNIT_OPTIONS[item.serviceCategory] : [];
            const legacyUnit = item.unit && !units.some((u) => u.value === item.unit) ? item.unit : null;
            return (
              <tr
                key={index}
                ref={(el) => {
                  rows.current[index] = el;
                }}
                className={dragging === index ? s.dragging : undefined}
              >
                <td className={s.handleCell}>
                  <button
                    type="button"
                    data-drag-handle
                    className={s.handle}
                    disabled={disabled || items.length < 2}
                    aria-label={`Kéo để đổi thứ tự dịch vụ ${index + 1} (hoặc dùng phím mũi tên lên/xuống)`}
                    title="Giữ và kéo để đổi thứ tự"
                    onPointerDown={(e) => startDrag(e, index)}
                    onPointerMove={drag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onLostPointerCapture={endDrag}
                    onKeyDown={(e) => keyMove(e, index)}
                  >
                    <GripVertical aria-hidden size={18} />
                  </button>
                </td>
                <td>
                  <select
                    aria-label={`Loại dịch vụ ${index + 1}`}
                    aria-invalid={!!error.serviceCategory}
                    disabled={disabled || locked}
                    title={
                      locked
                        ? 'Dịch vụ đang liên kết NCC — đổi bằng nút Chọn / đổi NCC trên dòng này.'
                        : undefined
                    }
                    value={item.serviceCategory ?? ''}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      onChange(
                        items.map((old, n) =>
                          n === index ? changeCategory(old, e.target.value as ServiceCategory) : old,
                        ),
                      );
                    }}
                  >
                    {!item.serviceCategory && <option value="">Chọn loại…</option>}
                    {Object.entries(PICKABLE_SERVICE_CATEGORIES).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                    {/* Dòng visa cũ (trước UC-D09): hiện để đọc, không chọn mới được. */}
                    {isVisaCategory(item.serviceCategory) && (
                      <option value="VISA" disabled>
                        {SERVICE_CATEGORIES.VISA}
                      </option>
                    )}
                  </select>
                  {locked && <p className={s.hint}>Liên kết NCC</p>}
                  {reviewUnlinked && !locked && !item.resource && !isVisaCategory(item.serviceCategory) && (
                    <p className={s.hint}>Cần chọn dịch vụ</p>
                  )}
                  {isVisaCategory(item.serviceCategory) && <p className={s.hint}>{VISA_MOVED_HINT}</p>}
                  <FieldError message={error.serviceCategory} />
                </td>
                <td>
                  <Input
                    aria-label={`Dịch vụ ${index + 1}`}
                    aria-invalid={!!error.description}
                    maxLength={4000}
                    disabled={disabled}
                    value={item.description}
                    placeholder="Tên địa điểm và dịch vụ"
                    onChange={(e) => patch(index, { description: e.target.value })}
                  />
                  <FieldError message={error.description} />
                  <MealPicker
                    category={item.serviceCategory}
                    meals={item.meals ?? []}
                    disabled={disabled}
                    index={index + 1}
                    onChange={(meals) => patch(index, { meals })}
                  />
                </td>
                <td>
                  <select
                    aria-label={`Đơn vị dịch vụ ${index + 1}`}
                    aria-invalid={!!error.unit}
                    disabled={disabled || !item.serviceCategory}
                    value={item.unit ?? ''}
                    onChange={(e) => patch(index, { unit: e.target.value || null })}
                  >
                    {!item.unit && <option value="">Chọn đơn vị…</option>}
                    {legacyUnit && <option value={legacyUnit}>{legacyUnit} (cũ)</option>}
                    {units.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                  <FieldError message={error.unit} />
                </td>
                <td>
                  <div className={s.actions}>
                    {onChooseResource && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Chọn / đổi NCC cho dịch vụ ${index + 1}`}
                        disabled={disabled}
                        onClick={() => onChooseResource(index)}
                      >
                        <Building2 aria-hidden /> Chọn / đổi NCC
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Đưa dịch vụ ${index + 1} lên`}
                      disabled={disabled || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Đưa dịch vụ ${index + 1} xuống`}
                      disabled={disabled || index === items.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Xoá dịch vụ ${index + 1}`}
                      disabled={disabled}
                      onClick={() => onChange(items.filter((_, n) => n !== index))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
          {!items.length && (
            <tr>
              <td colSpan={5}>
                Chưa có dịch vụ. Thêm lưu trú, nhà hàng, cảnh điểm hoặc xe cho ngày này.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={s.error}>
      {message}
    </p>
  );
}
