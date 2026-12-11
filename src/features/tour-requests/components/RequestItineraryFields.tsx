import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  emptyRow,
  MAX_ITINERARY_DAYS,
  MEAL_CODES,
  MEAL_LABEL,
  type ItineraryRow,
  type MealCode,
} from '../utils/request-itinerary';
import s from './TourRequestUi.module.css';

/**
 * "Lịch trình khách gửi" trong form yêu cầu: mỗi ngày tuyến, điểm đi, khách sạn nghỉ đêm và bữa ăn — AI điền từ
 * văn bản/file đối tác, saler sửa hoặc nhập tay. Không có lịch trình thì để trống.
 * Mỗi ngày có ô tỉnh/thành (trong các tỉnh của yêu cầu): trợ lý dựng lịch trình theo khách gửi cần biết ngày đó
 * ở tỉnh nào để chọn dịch vụ đúng khu vực.
 */
export function RequestItineraryFields({
  rows,
  onChange,
  provinces = [],
}: {
  rows: ItineraryRow[];
  onChange: (rows: ItineraryRow[]) => void;
  /** Tên tỉnh/thành đã chọn cho yêu cầu — lựa chọn cho ô tỉnh từng ngày. */
  provinces?: string[];
}) {
  const patch = (index: number, value: Partial<ItineraryRow>) =>
    onChange(rows.map((r, i) => (i === index ? { ...r, ...value } : r)));
  const toggleMeal = (index: number, meal: MealCode, on: boolean) => {
    const meals = rows[index].meals;
    patch(index, { meals: on ? [...meals, meal] : meals.filter((m) => m !== meal) });
  };
  return (
    <details className={s.itinerary} open={rows.length > 0}>
      <summary>
        Lịch trình khách gửi
        <span className={s.itineraryCount}>
          {rows.length ? `${rows.length} ngày` : 'chưa có — thêm nếu khách gửi lịch trình, khách sạn cụ thể'}
        </span>
      </summary>
      <ol className={s.itineraryList}>
        {rows.map((row, index) => (
          <li key={index} className={s.itineraryDay}>
            <div className={s.itineraryHead}>
              <strong>Ngày {index + 1}</strong>
              <Input
                aria-label={`Tuyến ngày ${index + 1}`}
                maxLength={200}
                value={row.title}
                placeholder="Tuyến, vd Hà Nội – Hạ Long"
                onChange={(e) => patch(index, { title: e.target.value })}
              />
              <select
                aria-label={`Tỉnh/thành ngày ${index + 1}`}
                className={`${s.select} ${s.itineraryProvince}`}
                value={row.province ?? ''}
                onChange={(e) => patch(index, { province: e.target.value || null })}
              >
                <option value="">— Tỉnh/thành —</option>
                {[...new Set([...provinces, ...(row.province ? [row.province] : [])])].map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Xoá ngày ${index + 1}`}
                title="Xoá ngày (các ngày sau dồn lên)"
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 aria-hidden className="size-4" />
              </Button>
            </div>
            <Input
              aria-label={`Điểm đi ngày ${index + 1}`}
              maxLength={1000}
              value={row.places}
              placeholder="Điểm tham quan, cách nhau dấu phẩy"
              onChange={(e) => patch(index, { places: e.target.value })}
            />
            <div className={s.itineraryHotel}>
              <Input
                aria-label={`Khách sạn ngày ${index + 1}`}
                maxLength={300}
                value={row.hotel}
                placeholder="Khách sạn nghỉ đêm (nếu khách chỉ định)"
                onChange={(e) => patch(index, { hotel: e.target.value })}
              />
              <span className={s.itineraryMeals} role="group" aria-label={`Bữa ăn ngày ${index + 1}`}>
                {MEAL_CODES.map((m) => (
                  <label key={m}>
                    <Checkbox
                      checked={row.meals.includes(m)}
                      onCheckedChange={(v) => toggleMeal(index, m, v === true)}
                    />
                    {MEAL_LABEL[m]}
                  </label>
                ))}
              </span>
            </div>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={rows.length >= MAX_ITINERARY_DAYS}
        onClick={() => onChange([...rows, emptyRow()])}
      >
        <Plus aria-hidden className="size-3.5" /> Thêm ngày
      </Button>
    </details>
  );
}
