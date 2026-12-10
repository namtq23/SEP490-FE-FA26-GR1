/**
 * Lịch trình từng ngày khách gửi (khách sạn, điểm đi, bữa ăn): AI trích từ văn bản/file đối tác, saler xem/sửa
 * trong form và lưu ở `tour_request.extraction.itinerary` (không thêm cột DB). Dùng để đối chiếu khi soạn tour.
 */
export type MealCode = 'B' | 'L' | 'D';
export const MEAL_CODES: readonly MealCode[] = ['B', 'L', 'D'];
export const MEAL_LABEL: Record<MealCode, string> = { B: 'Sáng', L: 'Trưa', D: 'Tối' };

export interface RequestItineraryDay {
  dayNumber: number;
  title: string;
  places: string[];
  province: string | null;
  hotel: string | null;
  hotelStars: number | null;
  meals: MealCode[];
}

/** Một ngày trong form (ô nhập là chuỗi; điểm tham quan cách nhau dấu phẩy). */
export interface ItineraryRow {
  title: string;
  places: string;
  hotel: string;
  meals: MealCode[];
  /** Tỉnh/thành của ngày (AI điền từ văn bản đối tác, saler chọn/sửa trong form). */
  province: string | null;
  hotelStars: number | null;
}

export const MAX_ITINERARY_DAYS = 60;

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Đọc an toàn `extraction.itinerary` đã lưu (yêu cầu cũ / nhập tay có thể không có hoặc sai dạng). */
export function itineraryOf(extraction: unknown): RequestItineraryDay[] {
  const raw = (extraction as { itinerary?: unknown } | null | undefined)?.itinerary;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
    .map((d, i) => {
      const stars = Number(d.hotelStars);
      return {
        dayNumber: Number.isInteger(d.dayNumber) ? Number(d.dayNumber) : i + 1,
        title: text(d.title, 200),
        places: Array.isArray(d.places) ? d.places.map((p) => text(p, 120)).filter(Boolean) : [],
        province: text(d.province, 100) || null,
        hotel: text(d.hotel, 300) || null,
        hotelStars: Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars : null,
        meals: MEAL_CODES.filter((m) => Array.isArray(d.meals) && d.meals.includes(m)),
      };
    })
    .sort((a, b) => a.dayNumber - b.dayNumber);
}

export const emptyRow = (): ItineraryRow => ({
  title: '',
  places: '',
  hotel: '',
  meals: [],
  province: null,
  hotelStars: null,
});

/** Lịch trình → hàng form. Ngày bị thiếu ở giữa (vd có ngày 1, 3) thì chèn hàng trống để số ngày khớp. */
export function toRows(days: RequestItineraryDay[]): ItineraryRow[] {
  const last = Math.min(Math.max(0, ...days.map((d) => d.dayNumber)), MAX_ITINERARY_DAYS);
  return Array.from({ length: last }, (_, i) => {
    const d = days.find((x) => x.dayNumber === i + 1);
    return d
      ? {
          title: d.title,
          places: d.places.join(', '),
          hotel: d.hotel ?? '',
          meals: d.meals,
          province: d.province,
          hotelStars: d.hotelStars,
        }
      : emptyRow();
  });
}

const blank = (r: ItineraryRow) => !r.title.trim() && !r.places.trim() && !r.hotel.trim() && !r.meals.length;

/** Hàng form → lịch trình lưu. Ngày = thứ tự hàng; bỏ các hàng trống ở cuối. */
export function fromRows(rows: ItineraryRow[]): RequestItineraryDay[] {
  let end = rows.length;
  while (end > 0 && blank(rows[end - 1])) end -= 1;
  return rows.slice(0, end).map((r, i) => ({
    dayNumber: i + 1,
    title: text(r.title, 200),
    places: r.places
      .split(/[,;\n、，]/)
      .map((p) => text(p, 120))
      .filter(Boolean)
      .slice(0, 10),
    province: r.province,
    hotel: text(r.hotel, 300) || null,
    hotelStars: r.hotelStars,
    meals: MEAL_CODES.filter((m) => r.meals.includes(m)),
  }));
}

/** "Sáng · Trưa · Tối" (rỗng nếu không có bữa). */
export function mealsText(meals: MealCode[]): string {
  return meals.map((m) => MEAL_LABEL[m]).join(' · ');
}
