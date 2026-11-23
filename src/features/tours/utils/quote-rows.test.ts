import { describe, expect, it } from 'vitest';
import type { QuoteService } from './quote-rows';
import { suggestRows, validateRows } from './quote-rows';

const base = {
  itemOrder: 1,
  roomTypeId: null,
  vehicleRouteId: null,
  vehicleTypeId: null,
  visaServiceId: null,
  menuPackageId: null,
  ticketTypeId: null,
  servicePriceId: null,
  meals: [],
  day: 1,
};
const services: QuoteService[] = [
  { ...base, id: 1, description: 'KS', serviceCategory: 'ACCOMMODATION', quantity: 1, unit: 'ROOM' },
  { ...base, id: 2, description: 'Xe', serviceCategory: 'TRANSPORT', quantity: null, unit: 'TRIP' },
];

describe('suggestRows', () => {
  it('fills suggestions and keeps manual edits when guests change', () => {
    const first = suggestRows(services, 20);
    expect(first[1]).toMatchObject({ quantity: 10, unit: 'ROOM', times: 1, manual: false });
    expect(first[2]!.quantity).toBe(1);
    const edited = { ...first, 1: { ...first[1]!, quantity: 12, manual: true } };
    expect(suggestRows(services, 30, edited)[1]!.quantity).toBe(12);
    expect(suggestRows(services, 30, edited, true)[1]).toMatchObject({ quantity: 15, manual: false });
  });
});

describe('validateRows', () => {
  it('flags empty, zero, fractional quantities and missing units', () => {
    const rows = suggestRows(services, 20);
    expect(validateRows(services, rows)).toEqual({});
    expect(validateRows(services, { ...rows, 1: { ...rows[1]!, quantity: 0 } })[1]).toBeDefined();
    expect(validateRows(services, { ...rows, 1: { ...rows[1]!, quantity: 1.5 } })[1]).toBeDefined();
    expect(validateRows(services, { ...rows, 2: { ...rows[2]!, unit: null } })[2]).toBeDefined();
    expect(validateRows(services, { ...rows, 2: { ...rows[2]!, times: null } })[2]).toBeDefined();
  });
  it('reports each field of a row separately, with upper bounds', () => {
    const rows = suggestRows(services, 20);
    expect(validateRows(services, { ...rows, 1: { ...rows[1]!, quantity: 0, times: 1001 } })[1]).toEqual({
      quantity: 'Số lượng tối thiểu là 1.',
      times: 'Số lần / đêm tối đa 1.000.',
    });
    expect(validateRows(services, { ...rows, 2: { ...rows[2]!, quantity: Number.NaN } })[2]).toEqual({
      quantity: 'Số lượng phải là số nguyên.',
    });
  });
  it('fills a default unit by category when the template left it empty', () => {
    const rows = suggestRows(
      [{ ...base, id: 9, description: 'Ăn trưa', serviceCategory: 'DINING', quantity: null, unit: null }],
      20,
    );
    expect(rows[9]).toMatchObject({ unit: 'PAX', quantity: 20 });
  });
});
