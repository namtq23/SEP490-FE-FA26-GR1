import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import type { PaxTierPricing } from '../services/quotation-pricing.api';
import type { SnapshotPaxTierPrices } from '../services/quotation-snapshot.api';
import { fromPricing, fromSnapshot } from './print-pax-tiers';

const snapshot: SnapshotPaxTierPrices = {
  currency: 'USD',
  options: [
    { code: 'A', name: '4★ trung tâm' },
    { code: 'B', name: '5★ ven biển' },
  ],
  rows: [
    {
      min: 10,
      max: 14,
      foc: 0,
      cells: [
        { code: 'A', pricePerPerson: 160.72 },
        { code: 'B', pricePerPerson: 172.1 },
      ],
    },
    { min: 15, max: 19, foc: 1, cells: [{ code: 'A', pricePerPerson: 171.43 }] },
  ],
};

describe('print pax tiers', () => {
  it('reads the frozen table from the sent snapshot', () => {
    expect(fromSnapshot(snapshot)).toEqual({
      currency: 'USD',
      options: [
        { code: 'A', name: '4★ trung tâm' },
        { code: 'B', name: '5★ ven biển' },
      ],
      rows: [
        {
          min: 10,
          max: 14,
          foc: 0,
          cells: [
            { code: 'A', pricePerPerson: 160.72 },
            { code: 'B', pricePerPerson: 172.1 },
          ],
        },
        { min: 15, max: 19, foc: 1, cells: [{ code: 'A', pricePerPerson: 171.43 }] },
      ],
    });
  });

  it('has no table for an old snapshot without prices', () => {
    expect(fromSnapshot(undefined)).toBeNull();
    expect(fromSnapshot({ ...snapshot, rows: [] })).toBeNull();
  });

  it('maps draft pricing and keeps only selling prices', () => {
    const data: PaxTierPricing = {
      quotationId: 3,
      currencyCode: 'VND',
      usingDefaultTiers: true,
      marginFloorPct: 12,
      options: [{ code: 'A', name: 'Báo giá', isSelected: true }],
      tiers: [
        {
          min: 10,
          max: 14,
          paying: 10,
          foc: 0,
          cells: [
            { code: 'A', pricePerPerson: 4500000, marginPct: 9.4, totalAmount: 45000000, belowFloor: true },
          ],
          notes: [{ code: 'VEHICLE_RESIZED', itemId: 7, dayNumber: 2, tone: 'info', message: 'xe 45 → 16 chỗ' }],
        },
      ],
    };
    const table = fromPricing(data, { options: [] } as unknown as BackendQuotationDetail);
    expect(table).toEqual({
      currency: 'VND',
      options: [{ code: 'A', name: 'Báo giá' }],
      rows: [{ min: 10, max: 14, foc: 0, cells: [{ code: 'A', pricePerPerson: 4500000 }] }],
    });
    expect(JSON.stringify(table)).not.toContain('margin');
    expect(JSON.stringify(table)).not.toContain('below');
  });

  it('falls back to the detail option name when BE returns none', () => {
    const data = {
      quotationId: 3,
      currencyCode: 'USD',
      usingDefaultTiers: true,
      marginFloorPct: null,
      options: [{ code: 'A', name: '', isSelected: true }],
      tiers: [{ min: 10, max: 14, paying: 10, foc: 0, cells: [], notes: [] }],
    } as PaxTierPricing;
    const table = fromPricing(data, {
      options: [{ code: 'A', name: 'Phương án gốc' }],
    } as unknown as BackendQuotationDetail);
    expect(table?.options).toEqual([{ code: 'A', name: 'Phương án gốc' }]);
  });
});
