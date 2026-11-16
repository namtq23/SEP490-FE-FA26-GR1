import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Check, Circle, GripVertical, Plus, X } from 'lucide-react';
import { dropIndex, moveItem } from '../utils/reorder';
import type { TourDay } from '../services/tours.types';
import s from './DayTabs.module.css';

/**
 * Thanh ngày ở màn soạn lịch trình: thấy toàn bộ ngày, chuyển ngày, thêm ngày, xoá ngày (×) và kéo
 * tay nắm để đổi vị trí ngày (← / → khi focus tay nắm). Nội dung ngày đi theo ngày khi đổi vị trí.
 */
export function DayTabs({
  days,
  current,
  dirty,
  busy,
  onSelect,
  onAdd,
  onDelete,
  onReorder,
}: {
  days: TourDay[];
  current: number;
  dirty: boolean;
  busy?: boolean;
  onSelect: (dayNumber: number) => void;
  /** Thêm một ngày vào cuối tour. */
  onAdd?: () => void;
  /** Hỏi xác nhận rồi xoá ngày (trang cha hiện hộp xác nhận). */
  onDelete?: (day: TourDay) => void;
  /** Thứ tự mới: order[i] = số ngày cũ đứng ở vị trí i+1. */
  onReorder?: (order: number[]) => void;
}) {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  // Kéo mượt như panel Thứ tự ngày: chụp vị trí lúc bắt đầu, tab kéo theo con trỏ bằng transform,
  // các tab khác trượt nhường chỗ; thả tay mới báo thứ tự mới.
  const start = useRef<{ x: number; mids: number[]; width: number } | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number; dx: number } | null>(null);

  function startDrag(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (busy || !onReorder || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rects = days.map((_, i) => items.current[i]?.getBoundingClientRect());
    start.current = {
      x: e.clientX,
      mids: rects.map((r) => (r ? r.left + r.width / 2 : 0)),
      width: (rects[index]?.width ?? 0) + 6,
    };
    setDrag({ from: index, to: index, dx: 0 });
  }
  function moveDrag(e: PointerEvent<HTMLButtonElement>) {
    if (!drag || !start.current) return;
    const dx = e.clientX - start.current.x;
    const to = dropIndex(start.current.mids, start.current.mids[drag.from]! + dx, drag.from);
    setDrag({ from: drag.from, to, dx });
  }
  function endDrag() {
    if (drag && drag.to !== drag.from)
      onReorder?.(moveItem(days, drag.from, drag.to).map((d) => d.dayNumber));
    start.current = null;
    setDrag(null);
  }
  function keyMove(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step || e.altKey || index + step < 0 || index + step >= days.length) return;
    e.preventDefault();
    onReorder?.(moveItem(days, index, index + step).map((d) => d.dayNumber));
  }
  useLayoutEffect(() => {
    const w = start.current?.width ?? 0;
    items.current.forEach((el, i) => {
      if (!el) return;
      let x = 0;
      if (drag) {
        const { from, to, dx } = drag;
        if (i === from) x = dx;
        else if (from < to && i > from && i <= to) x = -w;
        else if (to < from && i >= to && i < from) x = w;
      }
      el.style.transform = x ? `translateX(${x}px)` : '';
    });
  }, [drag]);

  return (
    <nav aria-label="Các ngày trong tour" className={s.bar} data-dragging={!!drag || undefined}>
      <ol className={s.list}>
        {days.map((d, index) => {
          const active = d.dayNumber === current;
          const filled = d.items.length > 0;
          return (
            <li
              key={d.id}
              ref={(el) => {
                items.current[index] = el;
              }}
              className={s.item}
              data-active={active || undefined}
              data-dragging={drag?.from === index || undefined}
            >
              {onReorder && days.length > 1 && (
                <button
                  type="button"
                  className={s.grip}
                  disabled={busy}
                  aria-label={`Kéo để đổi vị trí ngày ${d.dayNumber} (hoặc ← / →)`}
                  title="Kéo để đổi vị trí"
                  onPointerDown={(e) => startDrag(e, index)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={(e) => keyMove(e, index)}
                >
                  <GripVertical size={14} aria-hidden />
                </button>
              )}
              <button
                type="button"
                className={s.tab}
                disabled={busy && !active}
                aria-current={active ? 'step' : undefined}
                onClick={() => !active && onSelect(d.dayNumber)}
                title={`${d.items.length} dịch vụ`}
              >
                <span className={s.mark} data-filled={filled || undefined} aria-hidden>
                  {filled ? <Check size={12} /> : <Circle size={10} />}
                </span>
                <span className={s.text}>
                  <span className={s.no}>
                    Ngày {d.dayNumber}
                    {active && dirty && (
                      <span className={s.dirty} aria-label="chưa lưu">
                        •
                      </span>
                    )}
                  </span>
                  <span className={s.title}>{d.title || 'Chưa đặt tiêu đề'}</span>
                </span>
              </button>
              {onDelete && days.length > 1 && (
                <button
                  type="button"
                  className={s.remove}
                  disabled={busy}
                  aria-label={`Xoá ngày ${d.dayNumber}`}
                  title={`Xoá ngày ${d.dayNumber}`}
                  onClick={() => onDelete(d)}
                >
                  <X size={13} aria-hidden />
                </button>
              )}
            </li>
          );
        })}
        {onAdd && (
          <li>
            <button
              type="button"
              className={s.add}
              disabled={busy || days.length >= 60}
              onClick={onAdd}
              title="Thêm một ngày vào cuối tour"
            >
              <Plus size={14} aria-hidden /> Thêm ngày
            </button>
          </li>
        )}
      </ol>
    </nav>
  );
}
