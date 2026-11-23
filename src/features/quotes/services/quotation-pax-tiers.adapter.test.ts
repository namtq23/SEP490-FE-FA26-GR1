import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from './quotation-detail.api';
import type { PaxTierPricing } from './quotation-pricing.api';
import { toTierRows } from './quotation-pax-tiers.adapter';

const data: PaxTierPricing = {
  quotationId: 3,
  currencyCode: 'USD',
  usingDefaultTiers: true,
  marginFloorPct: 12,
  options: [{ code: 'A', name: 'Báo giá', isSelected: true }],
  tiers: [
    {
      min: 10,
      max: 14,
      paying: 10,
      foc: 0,
      cells: [{ code: 'A', pricePerPerson: 132, marginPct: 16.67, totalAmount: 1320, belowFloor: false }],
      notes: [{ code: 'VEHICLE_RESIZED', itemId: 7, dayNumber: 2, tone: 'info', message: 'xe 45 → 16 chỗ' }],
    },
  ],
};
const detail = { exchangeRateBaseCurrency: 'VND', exchangeRate: 25000 } as BackendQuotationDetail;

describe('toTierRows', () => {
  it('maps BE tiers to the shared table rows', () => {
    expect(toTierRows(data, detail)).toEqual([
      {
        tier: { min: 10, max: 14 },
        paying: 10,
        foc: 0,
        cells: [{ code: 'A', pricePerPaxUsd: 132, marginPct: 16.67, belowFloor: false }],
        notes: [{ code: 'vehicle_resized', itemId: '7', dayNo: 2, tone: 'info', message: 'xe 45 → 16 chỗ' }],
      },
    ]);
  });

  it('converts VND quotations to USD and drops non A/B/C option codes', () => {
    const vnd = {
      ...data,
      currencyCode: 'VND',
      tiers: [
        {
          ...data.tiers[0],
          cells: [
            { ...data.tiers[0].cells[0], pricePerPerson: 0.005 },
            { ...data.tiers[0].cells[0], code: 'D' },
          ],
        },
      ],
    };
    const rows = toTierRows(vnd, {
      exchangeRateBaseCurrency: 'USD',
      exchangeRate: 25000,
    } as BackendQuotationDetail);
    expect(rows[0].cells).toEqual([expect.objectContaining({ code: 'A', pricePerPaxUsd: 125 })]);
  });
});
