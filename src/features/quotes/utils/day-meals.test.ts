import { describe, expect, it } from 'vitest';
import { dayMeals, includedDayMeals, type MealItem } from './day-meals';

const dining = (dayNumber: number, meals: string[]): MealItem => ({
  dayNumber,
  serviceCategory: 'DINING',
  meals,
  occurrenceCount: 1,
});
const hotel = (dayNumber: number, nights: number, meals: string[]): MealItem => ({
  dayNumber,
  serviceCategory: 'ACCOMMODATION',
  meals,
  occurrenceCount: nights,
});

describe('dayMeals (UC-T03)', () => {
  it('bữa của nhà hàng tính đúng ngày, xếp sáng → trưa → tối', () => {
    const items = [dining(1, ['D']), dining(1, ['L']), dining(2, ['B'])];
    expect(dayMeals(items, 1)).toEqual(['L', 'D']);
    expect(dayMeals(items, 2)).toEqual(['B']);
    expect(dayMeals(items, 3)).toEqual([]);
  });

  it('ăn sáng gồm trong giá phòng: bữa sáng các ngày sau đêm nghỉ, đủ số đêm', () => {
    // Nhận phòng ngày 1, ở 2 đêm → sáng ngày 2 và ngày 3; ngày 1 (đến khách sạn) chưa có.
    const items = [hotel(1, 2, ['B'])];
    expect(dayMeals(items, 1)).toEqual([]);
    expect(dayMeals(items, 2)).toEqual(['B']);
    expect(dayMeals(items, 3)).toEqual(['B']);
    expect(dayMeals(items, 4)).toEqual([]);
  });

  it('khách sạn không có ăn sáng thì không thêm bữa; số đêm lẻ làm tròn lên, tối thiểu 1', () => {
    expect(dayMeals([hotel(1, 2, [])], 2)).toEqual([]);
    expect(dayMeals([hotel(1, 0, ['B'])], 2)).toEqual(['B']);
    expect(dayMeals([hotel(1, 1.5, ['B'])], 3)).toEqual(['B']);
  });

  it('gộp nhà hàng và khách sạn cùng ngày', () => {
    const items = [hotel(1, 1, ['B']), dining(2, ['L', 'D'])];
    expect(dayMeals(items, 2)).toEqual(['B', 'L', 'D']);
  });

  it('bỏ qua dòng chưa phân ngày, dịch vụ khác và dòng không có bữa', () => {
    const items: MealItem[] = [
      { dayNumber: null, serviceCategory: 'DINING', meals: ['B'], occurrenceCount: 1 },
      { dayNumber: 1, serviceCategory: 'ATTRACTION', meals: ['B'], occurrenceCount: 1 },
      { dayNumber: 1, serviceCategory: 'DINING', occurrenceCount: 1 },
    ];
    expect(dayMeals(items, 1)).toEqual([]);
  });
});

describe('includedDayMeals (màn soạn báo giá)', () => {
  const items = [
    { id: 1, dayNumber: 1, serviceCategory: 'DINING', meals: ['L'], occurrenceCount: 1 },
    { id: 2, dayNumber: 1, serviceCategory: 'DINING', meals: ['D'], occurrenceCount: 1 },
    { id: 3, dayNumber: 1, serviceCategory: 'ACCOMMODATION', meals: ['B'], occurrenceCount: 2 },
  ];
  it('chỉ tính dòng đang cộng vào tổng (phương án đang xem)', () => {
    const of = includedDayMeals(items, new Set([1, 3]))!;
    expect(of(1)).toEqual(['L']);
    expect(of(2)).toEqual(['B']);
    expect(of(3)).toEqual(['B']);
    expect(of(4)).toEqual([]);
  });
  it('báo giá mock (không có dòng API) → null', () => {
    expect(includedDayMeals(undefined, new Set())).toBeNull();
  });
});
