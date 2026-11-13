import { describe, expect, it } from 'vitest';
import type { TourItemInput } from '../services/tours.types';
import { changeCategory, hasItemErrors, unitLabel, validateTourItem, validateTourItems } from './tour-items';

const room: TourItemInput = {
  description: 'Mường Thanh Huế',
  serviceCategory: 'ACCOMMODATION',
  quantity: 10,
  unit: 'ROOM',
};

describe('changeCategory', () => {
  it('switches the unit to the new category default when the old one no longer fits', () => {
    expect(changeCategory(room, 'TRANSPORT').unit).toBe('TRIP');
    expect(changeCategory(room, 'ATTRACTION').unit).toBe('PAX');
  });
  it('keeps a unit that is still valid', () => {
    const meal = { ...room, serviceCategory: 'DINING' as const, unit: 'PAX' };
    expect(changeCategory(meal, 'VISA').unit).toBe('PAX');
  });
});

describe('validateTourItem', () => {
  it('accepts a complete row', () => {
    expect(validateTourItem(room)).toEqual({});
  });
  it('reports every missing field', () => {
    expect(
      validateTourItem({ description: '  ', serviceCategory: null, quantity: null, unit: null }),
    ).toEqual({
      serviceCategory: expect.any(String),
      description: expect.any(String),
      quantity: expect.any(String),
      unit: expect.any(String),
    });
  });
  it('rejects zero, negative and fractional quantities', () => {
    expect(validateTourItem({ ...room, quantity: 0 }).quantity).toBeDefined();
    expect(validateTourItem({ ...room, quantity: -2 }).quantity).toBeDefined();
    expect(validateTourItem({ ...room, quantity: 1.5 }).quantity).toBeDefined();
  });
  it('rejects a free-text or mismatched unit', () => {
    expect(validateTourItem({ ...room, unit: '1' }).unit).toBeDefined();
    expect(validateTourItem({ ...room, unit: 'TRIP' }).unit).toBeDefined();
  });
  it('summarises errors across rows', () => {
    expect(hasItemErrors(validateTourItems([room]))).toBe(false);
    expect(hasItemErrors(validateTourItems([room, { ...room, quantity: 0 }]))).toBe(true);
  });
});

describe('unitLabel', () => {
  it('translates codes and keeps legacy free text', () => {
    expect(unitLabel('ROOM')).toBe('phòng/đêm');
    expect(unitLabel('khách/bữa')).toBe('khách/bữa');
    expect(unitLabel(null)).toBe('');
  });
});
