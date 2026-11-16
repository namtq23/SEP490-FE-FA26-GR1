import { Check, Circle } from 'lucide-react';
import type { TourDay } from '../services/tours.types';
import s from './DayTabs.module.css';

/**
 * Thanh chọn ngày ở màn soạn lịch trình: thấy toàn bộ ngày của tour, ngày nào đã có dịch vụ,
 * ngày đang sửa và ngày đang có thay đổi chưa lưu — chuyển ngày không cần quay về chi tiết tour.
 */
export function DayTabs({
  days,
  current,
  dirty,
  onSelect,
}: {
  days: TourDay[];
  current: number;
  dirty: boolean;
  onSelect: (dayNumber: number) => void;
}) {
  return (
    <nav aria-label="Các ngày trong tour" className={s.bar}>
      <ol className={s.list}>
        {days.map((d) => {
          const active = d.dayNumber === current;
          const filled = d.items.length > 0;
          return (
            <li key={d.id}>
              <button
                type="button"
                className={s.tab}
                data-active={active || undefined}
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
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
