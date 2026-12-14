import { describe, expect, it } from 'vitest';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { PriceCell } from '../services/price-sheet.types';
import { versionDiff } from './version-diff';

const segment: MarketSegment = {
  id: 'seg-1',
  name: 'Nội địa',
  code: 'DOM',
  countries: [],
  markupMinPct: 5,
  markupMaxPct: 20,
  sortOrder: 1,
};
const hotelItem: ServiceItem = {
  id: 'item-1',
  supplierId: 'sup-1',
  code: 'DLX',
  type: 'hotel',
  name: 'Phòng Deluxe',
  isRoh: false,
  capacity: 2,
  active: true,
  sortOrder: 1,
};
const vehicleItem: ServiceItem = {
  id: 'item-2',
  supplierId: 'sup-2',
  code: 'BUS45',
  type: 'vehicle',
  name: 'Xe 45 chỗ',
  standardKm: 100,
  standardHours: 8,
  seats: 45,
  active: true,
  sortOrder: 2,
};

const cell = (overrides: Partial<PriceCell> = {}): PriceCell => ({
  id: 'c-1',
  sheetId: 's-1',
  serviceItemId: 'item-1',
  segmentId: 'seg-1',
  currency: 'VND',
  commonPrice: 1_000_000,
  offerPrice: null,
  singleSupplement: null,
  focPolicy: null,
  extraKmPrice: null,
  ...overrides,
});

describe('versionDiff (#108)', () => {
  it('marks row changed when focPolicy changes even if NET price stays identical', () => {
    const rows = versionDiff(
      { items: [hotelItem], segments: [segment], cells: [cell({ focPolicy: { paid: 15, free: 1 } })] },
      { items: [hotelItem], segments: [segment], cells: [cell({ focPolicy: { paid: 20, free: 1 } })] },
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('changed');
    expect(rows[0].oldNet).toBe(1_000_000);
    expect(rows[0].newNet).toBe(1_000_000);
    expect(rows[0].oldMeta).toContain('FOC 15+1');
    expect(rows[0].newMeta).toContain('FOC 20+1');
  });

  it('marks row changed when singleSupplement or extraKmPrice changes', () => {
    const rows = versionDiff(
      {
        items: [hotelItem, vehicleItem],
        segments: [segment],
        cells: [
          cell({ serviceItemId: 'item-1', singleSupplement: 400_000 }),
          cell({ serviceItemId: 'item-2', commonPrice: 2_000_000, extraKmPrice: 15_000 }),
        ],
      },
      {
        items: [hotelItem, vehicleItem],
        segments: [segment],
        cells: [
          cell({ serviceItemId: 'item-1', singleSupplement: 500_000 }),
          cell({ serviceItemId: 'item-2', commonPrice: 2_000_000, extraKmPrice: 20_000 }),
        ],
      },
    );
    expect(rows.map((r) => r.status)).toEqual(['changed', 'changed']);
    expect(rows[0].oldMeta).toContain('PT đơn');
    expect(rows[1].newMeta).toContain('Km phát sinh');
  });

  it('keeps row unchanged when NET and extras are identical', () => {
    const rows = versionDiff(
      { items: [hotelItem], segments: [segment], cells: [cell({ focPolicy: { paid: 15, free: 1 } })] },
      { items: [hotelItem], segments: [segment], cells: [cell({ focPolicy: { paid: 15, free: 1 } })] },
    );
    expect(rows[0].status).toBe('unchanged');
  });
});
