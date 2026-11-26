import { describe, expect, it } from 'vitest';
import { allowedMeals, mealNote, mealText, normalizeMeals, toggleMeal } from './meals';
import { changeCategory } from './tour-items';

describe('meals (UC-T03)', () => {
  it('nhà hàng được cả ba bữa, khách sạn chỉ bữa sáng, loại khác không có bữa', () => {
    expect(allowedMeals('DINING')).toEqual(['B', 'L', 'D']);
    expect(allowedMeals('ACCOMMODATION')).toEqual(['B']);
    for (const c of ['TRANSPORT', 'VISA', 'ATTRACTION', null]) expect(allowedMeals(c)).toEqual([]);
  });

  it('normalizeMeals bỏ trùng, xếp sáng → trưa → tối, bỏ bữa không hợp lệ', () => {
    expect(normalizeMeals('DINING', ['D', 'B', 'D'])).toEqual(['B', 'D']);
    expect(normalizeMeals('ACCOMMODATION', ['D', 'B'])).toEqual(['B']);
    expect(normalizeMeals('ATTRACTION', ['B'])).toEqual([]);
    expect(normalizeMeals('DINING')).toEqual([]);
  });

  it('toggleMeal bật/tắt một bữa và giữ thứ tự chuẩn', () => {
    expect(toggleMeal('DINING', ['D'], 'B')).toEqual(['B', 'D']);
    expect(toggleMeal('DINING', ['B', 'D'], 'B')).toEqual(['D']);
    expect(toggleMeal('ACCOMMODATION', [], 'L')).toEqual([]);
    expect(toggleMeal('ACCOMMODATION', [], 'B')).toEqual(['B']);
  });

  it('mealText ghép tên bữa tiếng Việt', () => {
    expect(mealText(['D', 'B'])).toBe('Sáng · Tối');
    expect(mealText(['B', 'L', 'D'])).toBe('Sáng · Trưa · Tối');
    expect(mealText([])).toBe('');
    expect(mealText()).toBe('');
  });

  it('mealNote cho nhãn bữa theo từng dòng (E1-03)', () => {
    expect(mealNote('DINING', ['L', 'B'])).toBe('Bữa: Sáng · Trưa');
    expect(mealNote('DINING', ['D'])).toBe('Bữa: Tối');
    expect(mealNote('ACCOMMODATION', ['B'])).toBe('Ăn sáng gồm trong giá phòng');
    expect(mealNote('DINING', [])).toBe('');
    expect(mealNote('DINING')).toBe('');
    expect(mealNote('ATTRACTION', ['B'])).toBe('');
  });

  it('đổi loại dịch vụ thì bữa không còn hợp lệ tự rơi', () => {
    const dining = {
      description: 'Ăn',
      serviceCategory: 'DINING',
      quantity: 2,
      unit: 'PAX',
      meals: ['B', 'L', 'D'],
    } as const;
    const toHotel = changeCategory({ ...dining, meals: [...dining.meals] }, 'ACCOMMODATION');
    expect(toHotel.meals).toEqual(['B']);
    expect(changeCategory({ ...dining, meals: [...dining.meals] }, 'ATTRACTION').meals).toEqual([]);
    expect(changeCategory({ ...dining, meals: [...dining.meals] }, 'DINING').meals).toEqual(['B', 'L', 'D']);
  });
});
