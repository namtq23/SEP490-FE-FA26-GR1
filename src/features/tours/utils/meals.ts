/**
 * Bữa ăn của dịch vụ trong ngày (UC-T03): B sáng · L trưa · D tối.
 * Nhà hàng/suất ăn: bất kỳ bữa nào; khách sạn: chỉ bữa sáng ("ăn sáng gồm trong giá phòng"); loại khác: không có.
 */
export const MEAL_CODES = ['B', 'L', 'D'] as const;
export type Meal = (typeof MEAL_CODES)[number];

/** Nhãn tiếng Việt cho ô chọn S/T/T (Sáng / Trưa / Tối). */
export const MEAL_LABELS: Record<Meal, string> = { B: 'Sáng', L: 'Trưa', D: 'Tối' };

export function allowedMeals(category: string | null | undefined): readonly Meal[] {
  if (category === 'DINING') return MEAL_CODES;
  if (category === 'ACCOMMODATION') return ['B'];
  return [];
}

/** Bỏ trùng, xếp sáng → trưa → tối và bỏ bữa loại dịch vụ không được phép (đổi loại thì bữa tự rơi bớt). */
export function normalizeMeals(category: string | null | undefined, meals: readonly string[] = []): Meal[] {
  const allowed = allowedMeals(category);
  return MEAL_CODES.filter((m) => meals.includes(m) && allowed.includes(m));
}

/** Bật/tắt một bữa, giữ thứ tự chuẩn. */
export function toggleMeal(
  category: string | null | undefined,
  meals: readonly string[],
  meal: Meal,
): Meal[] {
  return normalizeMeals(category, meals.includes(meal) ? meals.filter((m) => m !== meal) : [...meals, meal]);
}

/** "Sáng · Trưa · Tối" (rỗng khi không có bữa). */
export function mealText(meals: readonly string[] = []): string {
  return MEAL_CODES.filter((m) => meals.includes(m))
    .map((m) => MEAL_LABELS[m])
    .join(' · ');
}

/**
 * Nhãn bữa trên một dòng dịch vụ (Chi tiết tour, bảng chương trình).
 * Khách sạn có bữa sáng → "Ăn sáng gồm trong giá phòng"; nhà hàng → "Bữa: Sáng · Trưa"; còn lại rỗng.
 */
export function mealNote(category: string | null | undefined, meals: readonly string[] = []): string {
  const valid = normalizeMeals(category, meals);
  if (!valid.length) return '';
  return category === 'ACCOMMODATION' ? 'Ăn sáng gồm trong giá phòng' : `Bữa: ${mealText(valid)}`;
}
