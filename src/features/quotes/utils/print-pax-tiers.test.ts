import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import type { SnapshotPaxTierPrices } from '../services/quotation-snapshot.api';
import { snapshotTierRows } from './print-pax-tiers';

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
const detail = { exchangeRateBaseCurrency: 'VND', exchangeRate: 25000 } as BackendQuotationDetail;

describe('print pax tiers from the frozen snapshot', () => {
  it('maps rows into the shared TierRow shape (USD unchanged, no margin flag)', () => {
    expect(snapshotTierRows(snapshot, detail)).toEqual([
      {
        tier: { min: 10, max: 14 },
        paying: 10,
        foc: 0,
        cells: [
          { code: 'A', pricePerPaxUsd: 160.72, marginPct: 0, belowFloor: false },
          { code: 'B', pricePerPaxUsd: 172.1, marginPct: 0, belowFloor: false },
        ],
        notes: [],
      },
      {
        tier: { min: 15, max: 19 },
        paying: 15,
        foc: 1,
        cells: [{ code: 'A', pricePerPaxUsd: 171.43, marginPct: 0, belowFloor: false }],
        notes: [],
      },
    ]);
  });

  it('converts a non-USD snapshot through the quotation exchange rate', () => {
    const vnd: SnapshotPaxTierPrices = {
      ...snapshot,
      currency: 'VND',
      rows: [{ min: 10, max: 14, foc: 0, cells: [{ code: 'A', pricePerPerson: 0.005 }] }],
    };
    const rows = snapshotTierRows(vnd, {
      exchangeRateBaseCurrency: 'USD',
      exchangeRate: 25000,
    } as BackendQuotationDetail);
    expect(rows?.[0].cells).toEqual([
      expect.objectContaining({ code: 'A', pricePerPaxUsd: 125, belowFloor: false }),
    ]);
  });

  it('returns undefined for a missing or empty snapshot', () => {
    expect(snapshotTierRows(undefined, detail)).toBeUndefined();
    expect(snapshotTierRows(null, detail)).toBeUndefined();
    expect(snapshotTierRows({ ...snapshot, rows: [] }, detail)).toBeUndefined();
  });
});
