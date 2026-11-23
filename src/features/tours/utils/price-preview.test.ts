import { describe, expect, it } from 'vitest';
import type { PricePreviewRow } from '../services/tour-quotation.api';
import { previewLabel, previewSummary } from './price-preview';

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
