import { describe, expect, it } from 'vitest';
import type { AttractionTicket } from '@/features/suppliers/services/service-item.types';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { PriceCell } from '../services/price-sheet.types';
import { buildSheetGrid, parseSheetGrid } from './sheet-excel';
import { copySeasonCells } from './copy-season';

const items: AttractionTicket[] = [
  {
    id: '41',
    supplierId: '7',
    type: 'attraction',
    code: 'TICKET-41',
    name: 'Vé người lớn',
    active: true,
    sortOrder: 1,
    venue: 'Cảnh điểm A',
    ticketType: 'Người lớn',
    publishedPriceVnd: null,
  },
];
const segments = [{ id: '3', code: 'EA', name: 'Đông Á' }] as MarketSegment[];
const cells = [
  {
    id: '9',
    sheetId: '5',
    serviceItemId: '41',
    segmentId: '3',
    currency: 'VND',
    commonPrice: 200000,
    offerPrice: 180000,
    singleSupplement: null,
    extraKmPrice: null,
    focPolicy: { paid: 20, free: 1 },
    note: 'Đã gồm ăn trưa',
  },
] as PriceCell[];
const grid = () => buildSheetGrid(items, segments, cells).map((row) => row.map(String));
const ctx = { items, segments, cells, currency: 'VND' as const };
describe('attraction spreadsheet and copy contract', () => {
  it('round-trips ticket identities, common/offer, FOC and combo notes', () => {
    const rows = parseSheetGrid(grid(), ctx);
    expect(rows[0]).toMatchObject({
      status: 'unchanged',
      patch: {
        serviceItemId: '41',
        segmentId: '3',
        commonPrice: 200000,
        offerPrice: 180000,
        focPolicy: { paid: 20, free: 1 },
        note: 'Đã gồm ăn trưa',
      },
    });
  });
  it('rejects irrelevant hotel/vehicle surcharges before sending a ticket import', () => {
    for (const index of [6, 8]) {
      const rows = grid();
      rows[1][index] = '10000';
      expect(parseSheetGrid(rows, ctx)[0]).toMatchObject({
        status: 'error',
        error: expect.stringContaining('vé tham quan'),
      });
    }
  });
  it('copies prices by stable ticket/segment ID and retains FOC without changing source', () => {
    const patches = copySeasonCells(cells, 10);
    expect(patches[0]).toMatchObject({
      serviceItemId: '41',
      segmentId: '3',
      commonPrice: 220000,
      offerPrice: 198000,
      focPolicy: { paid: 20, free: 1 },
    });
    expect(cells[0].offerPrice).toBe(180000);
  });
});
