import { allowedMeals, MEAL_LABELS, toggleMeal, type Meal } from '../utils/meals';

/**
 * Ô chọn bữa ăn của một dịch vụ (UC-T03): nhà hàng có ba ô Sáng / Trưa / Tối; khách sạn có một ô
 * "Ăn sáng gồm trong giá phòng"; loại khác không hiện gì.
 */
export function MealPicker({
  category,
  meals,
  disabled,
  index,
  onChange,
}: {
  category: string | null;
  meals: readonly string[];
  disabled: boolean;
  /** Số thứ tự dịch vụ (từ 1) cho nhãn đọc màn hình. */
  index: number;
  onChange: (meals: Meal[]) => void;
}) {
  const options = allowedMeals(category);
  if (!options.length) return null;
  if (category === 'ACCOMMODATION')
    return (
      <label className="mt-1 flex items-center gap-1.5 text-caption text-ink-2">
        <input
          type="checkbox"
          disabled={disabled}
          checked={meals.includes('B')}
          onChange={() => onChange(toggleMeal(category, meals, 'B'))}
          aria-label={`Ăn sáng gồm trong giá phòng, dịch vụ ${index}`}
        />
        Ăn sáng gồm trong giá phòng
      </label>
    );
  return (
    <fieldset className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 border-0 p-0 text-caption text-ink-2">
      <legend className="sr-only">Bữa ăn của dịch vụ {index}</legend>
      <span aria-hidden>Bữa:</span>
      {options.map((meal) => (
        <label key={meal} className="flex items-center gap-1">
          <input
            type="checkbox"
            disabled={disabled}
            checked={meals.includes(meal)}
            onChange={() => onChange(toggleMeal(category, meals, meal))}
            aria-label={`Bữa ${MEAL_LABELS[meal].toLowerCase()}, dịch vụ ${index}`}
          />
          {MEAL_LABELS[meal]}
        </label>
      ))}
    </fieldset>
  );
}
