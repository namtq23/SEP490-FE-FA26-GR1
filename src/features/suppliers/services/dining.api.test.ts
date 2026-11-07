import { describe, expect, it } from 'vitest';
import { toMealItem, toMenuBody } from './dining.api';

describe('dining mapping', () => {
  it('maps a BE menu package to the FE meal item', () => {
    const item = toMealItem(
      {
        id: 9,
        restaurantId: 4,
        name: 'Set trưa',
        mealType: 'LUNCH',
        menuContent: '6 món',
        minimumGuests: 10,
        menuItems: { minPax: 10, maxPax: null, items: [{ name: 'Gỏi cuốn', note: '' }] },
      },
      '3',
      'Việt',
      1,
    );
    expect(item).toMatchObject({
      id: '9',
      supplierId: '3',
      type: 'restaurant',
      code: 'MENU-9',
      mealType: 'lunch',
      cuisine: 'Việt',
      minimumGuests: 10,
      menuContent: '6 món',
      menuItems: { minPax: 10, maxPax: null, items: [{ name: 'Gỏi cuốn', note: '' }] },
    });
  });

  it('defaults a missing meal type to set menu', () => {
    const item = toMealItem(
      {
        id: 1,
        restaurantId: 1,
        name: 'X',
        mealType: null,
        menuContent: null,
        minimumGuests: null,
        menuItems: null,
      },
      '3',
    );
    expect(item.mealType).toBe('set');
    expect(item.minimumGuests).toBeUndefined();
    expect(item.menuItems).toBeNull();
  });

  it('sends only the columns the BE stores', () => {
    expect(
      toMenuBody({
        supplierId: '3',
        type: 'restaurant',
        code: 'X',
        name: 'Set tối',
        active: true,
        sortOrder: 1,
        mealType: 'dinner',
        standardUsd: 15,
        cuisine: 'Hoa',
        dietarySupport: ['Chay'],
        minimumGuests: 8,
        menuItems: { minPax: null, maxPax: null, items: [{ name: 'Cá hấp' }] },
      }),
    ).toEqual({
      name: 'Set tối',
      mealType: 'DINNER',
      menuContent: null,
      minimumGuests: 8,
      menuItems: { minPax: null, maxPax: null, items: [{ name: 'Cá hấp' }] },
    });
  });
});
