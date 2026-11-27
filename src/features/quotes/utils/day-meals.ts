import { MEAL_CODES, type Meal } from '@/features/tours/utils/meals';

export interface MealItem {
  dayNumber?: number | null;
  serviceCategory?: string | null;
  meals?: string[];
  occurrenceCount: number;
}

/**
 * Các bữa ăn đã có trong một ngày (UC-T03), theo thứ tự sáng → trưa → tối:
 * - nhà hàng/suất ăn: các bữa của dịch vụ, tính vào đúng ngày của dòng;
 * - khách sạn có "ăn sáng gồm trong giá phòng": bữa sáng của mỗi buổi sáng sau đêm nghỉ, tức các ngày
 *   từ ngày sau ngày nhận phòng, đủ số đêm ở (nhận phòng ngày 1 ở 2 đêm → sáng ngày 2 và ngày 3).
 * Truyền vào các dòng đang được tính (đúng phương án đã chọn).
 */
export function dayMeals(items: MealItem[], dayNumber: number): Meal[] {
  const found = new Set<Meal>();
  for (const item of items) {
    if (!item.dayNumber || !item.meals?.length) continue;
    if (item.serviceCategory === 'DINING' && item.dayNumber === dayNumber)
      for (const m of MEAL_CODES) if (item.meals.includes(m)) found.add(m);
    if (item.serviceCategory === 'ACCOMMODATION' && item.meals.includes('B')) {
      const nights = Math.max(1, Math.ceil(item.occurrenceCount));
      if (dayNumber > item.dayNumber && dayNumber <= item.dayNumber + nights) found.add('B');
    }
  }
  return MEAL_CODES.filter((m) => found.has(m));
}

/**
 * Bữa ăn từng ngày trên màn soạn báo giá thật: chỉ tính các dòng đang cộng vào tổng (đúng phương án đang xem),
 * cùng cách tính với bản gửi khách. Báo giá mock (không có apiDetail) → null (không hiện chip).
 */
export function includedDayMeals(
  apiItems: (MealItem & { id: number })[] | undefined,
  includedApiIds: ReadonlySet<number>,
): ((dayNumber: number) => Meal[]) | null {
  if (!apiItems) return null;
  const items = apiItems.filter((i) => includedApiIds.has(i.id));
  return (dayNumber) => dayMeals(items, dayNumber);
}
