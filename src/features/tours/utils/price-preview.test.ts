import { describe, expect, it } from 'vitest';
import type { PricePreviewRow } from '../services/tour-quotation.api';
import { checkPreviewUnit, previewLabel, previewSummary, quoteUnitsMatch } from './price-preview';

const base: PricePreviewRow = {
  tourItemId: 1,
  dayNumber: 2,
  date: '2027-02-02',
  status: 'NO_PRICE',
  price: null,
  suggestion: null,
};
const priced: PricePreviewRow = {
  ...base,
  status: 'PRICED',
  price: { id: 9, netPrice: 42.5, currencyCode: 'USD', pricingUnit: 'ROOM', supplierName: 'Mường Thanh' },
};

describe('previewLabel', () => {
  it('shows the matched net price with its unit and supplier', () => {
    expect(previewLabel(priced)).toEqual({ tone: 'ok', text: '42,5 USD/phòng/đêm', hint: 'Mường Thanh' });
  });
  it('explains why a line will wait for a price', () => {
    expect(previewLabel(base)).toMatchObject({ tone: 'warn', text: 'Không có giá hiệu lực 02/02' });
    expect(previewLabel({ ...base, status: 'NO_LINK' }).tone).toBe('wait');
    expect(previewLabel({ ...base, status: 'MULTIPLE' }).text).toBe('Nhiều giá cùng khớp');
  });
});

describe('previewSummary', () => {
  it('counts priced versus pending lines', () => {
    expect(previewSummary([priced, base, { ...base, status: 'NO_LINK' }])).toEqual({
      priced: 1,
      pending: 2,
      total: 3,
    });
  });
});

describe('đơn vị dòng so với đơn vị giá', () => {
  const route: PricePreviewRow = {
    ...priced,
    price: { id: 3, netPrice: 1926000, currencyCode: 'VND', pricingUnit: 'PACKAGE', supplierName: 'Bắc Hành' },
  };
  it('xe theo chuyến dùng được giá gói của tuyến, xe/ngày thì không', () => {
    expect(quoteUnitsMatch('TRIP', 'PACKAGE', 'TRANSPORT')).toBe(true);
    expect(quoteUnitsMatch('VEHICLE_DAY', 'PACKAGE', 'TRANSPORT')).toBe(false);
    expect(quoteUnitsMatch('PAX', 'PERSON', 'DINING')).toBe(true);
    expect(quoteUnitsMatch('TABLE', 'PERSON', 'DINING')).toBe(false);
  });
  it('báo không khớp thay vì báo có giá, và không tính vào số dòng tự có giá', () => {
    expect(checkPreviewUnit(route, 'TRIP', 'TRANSPORT')).toBe(route);
    const bad = checkPreviewUnit(route, 'VEHICLE_DAY', 'TRANSPORT')!;
    expect(bad.status).toBe('UNIT_MISMATCH');
    expect(previewLabel(bad)).toMatchObject({ tone: 'warn', text: 'Giá tính theo gói, dòng đang theo xe/ngày' });
    expect(previewSummary([bad, route]).priced).toBe(1);
  });
});
