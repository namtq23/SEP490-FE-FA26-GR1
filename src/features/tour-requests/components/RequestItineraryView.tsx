import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { mealsText, type RequestItineraryDay } from '../utils/request-itinerary';
import s from './RequestReference.module.css';

/** Lịch trình khách gửi, chỉ đọc. `highlightDay` (đang soạn ngày đó) được tô và cuộn tới. */
export function RequestItineraryView({
  days,
  highlightDay,
}: {
  days: RequestItineraryDay[];
  highlightDay?: number;
}) {
  const current = useRef<HTMLLIElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [highlightDay]);
  if (!days.length) return null;
  return (
    <ol className={s.days}>
      {days.map((d) => {
        const on = d.dayNumber === highlightDay;
        const meals = mealsText(d.meals);
        return (
          <li
            key={d.dayNumber}
            ref={on ? current : undefined}
            className={cn(s.day, on && s.dayOn)}
            aria-current={on ? 'step' : undefined}
          >
            <p className={s.dayTitle}>
              <span className={s.dayNo}>Ngày {d.dayNumber}</span>
              {d.title || <span className={s.muted}>Chưa ghi tuyến</span>}
            </p>
            {d.places.length > 0 && <p className={s.dayLine}>{d.places.join(' · ')}</p>}
            {d.hotel && (
              <p className={s.dayLine}>
                <span className={s.label}>Khách sạn:</span> {d.hotel}
                {d.hotelStars ? ` (${d.hotelStars}★)` : ''}
              </p>
            )}
            {meals && (
              <p className={s.dayLine}>
                <span className={s.label}>Bữa ăn:</span> {meals}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
