import { describe, expect, it } from 'vitest';
import { suggestQuantity } from './suggest-quantity';

describe('suggestQuantity (đoàn 50 + 2 FOC = 52 khách)', () => {
  const N = 52;
  it('rooms: half the guests rounded up', () => {
    expect(suggestQuantity({ serviceCategory: 'ACCOMMODATION', unit: 'ROOM', quantity: 1 }, N)).toMatchObject(
      { quantity: 26, auto: true },
    );
    expect(
      suggestQuantity({ serviceCategory: 'ACCOMMODATION', unit: 'ROOM', quantity: 1 }, 21).quantity,
    ).toBe(11);
  });
  it('meals, tickets and visas: one per guest; tables of 10', () => {
    expect(suggestQuantity({ serviceCategory: 'DINING', unit: 'PAX', quantity: 1 }, N).quantity).toBe(52);
    expect(suggestQuantity({ serviceCategory: 'DINING', unit: 'TABLE', quantity: 1 }, N).quantity).toBe(6);
    expect(suggestQuantity({ serviceCategory: 'ATTRACTION', unit: 'PAX', quantity: 1 }, N).quantity).toBe(52);
    expect(suggestQuantity({ serviceCategory: 'VISA', unit: 'PAX', quantity: 1 }, N).quantity).toBe(52);
  });
  it('transport and unknown units start at 1 for the seller to enter (template has no quantity)', () => {
    expect(suggestQuantity({ serviceCategory: 'TRANSPORT', unit: 'TRIP', quantity: 2 }, N)).toMatchObject({
      quantity: 1,
      auto: false,
    });
    expect(
      suggestQuantity({ serviceCategory: 'DINING', unit: 'khách/bữa', quantity: null }, N),
    ).toMatchObject({
      quantity: 1,
      auto: false,
    });
    expect(suggestQuantity({ serviceCategory: null, unit: null, quantity: null }, N).quantity).toBe(1);
  });
  it('never suggests less than one', () => {
    expect(suggestQuantity({ serviceCategory: 'ACCOMMODATION', unit: 'ROOM', quantity: 1 }, 0).quantity).toBe(
      1,
    );
  });
});
