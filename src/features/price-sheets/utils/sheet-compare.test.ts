import { describe, expect, it } from 'vitest';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { buildSheetCompare } from './sheet-compare';

function detail(
  id: string,
  version: number,
  items: { id: string; name: string }[],
  segments: { id: string; name: string }[],
  cells: { serviceItemId: string; segmentId: string; commonPrice?: number | null; offerPrice?: number | null }[],
): PriceSheetDetail {
  return {
    sheet: { id, version, currency: 'VND' } as PriceSheetDetail['sheet'],
    supplier: { id: 's1', name: 'NCC A' } as PriceSheetDetail['supplier'],
    contract: { id: 'c1', code: 'HD-01' } as PriceSheetDetail['contract'],
    season: { id: 'se1', name: 'Hè 2026' } as PriceSheetDetail['season'],
    items: items as PriceSheetDetail['items'],
    segments: segments as PriceSheetDetail['segments'],
    cells: cells.map((c) => ({
      id: `${id}:${c.serviceItemId}:${c.segmentId}`,
      sheetId: id,
      currency: 'VND',
      commonPrice: c.commonPrice ?? null,
      offerPrice: c.offerPrice ?? null,
      singleSupplement: null,
      focPolicy: null,
      extraKmPrice: null,
      ...c,
    })) as PriceSheetDetail['cells'],
    previous: null,
    history: [],
    people: {},
  };
}

const items = [{ id: 'i1', name: 'Phòng Deluxe' }];
const segments = [{ id: 'sg1', name: 'Đông Nam Á' }];

describe('buildSheetCompare', () => {
  it('bỏ cột khi mọi bảng đều không có giá', () => {
    const a = detail('a', 1, items, segments, []);
    const b = detail('b', 2, items, segments, []);
    const result = buildSheetCompare([a, b], 'a');
    expect(result.columns).toHaveLength(0);
  });

  it('bảng mốc luôn có deltaPct null, bảng khác tính đúng dấu', () => {
    const a = detail('a', 1, items, segments, [{ serviceItemId: 'i1', segmentId: 'sg1', commonPrice: 100 }]);
    const b = detail('b', 2, items, segments, [{ serviceItemId: 'i1', segmentId: 'sg1', commonPrice: 120 }]);
    const result = buildSheetCompare([a, b], 'a');
    const rowA = result.rows.find((r) => r.sheetId === 'a')!;
    const rowB = result.rows.find((r) => r.sheetId === 'b')!;
    expect(rowA.cells[0].deltaPct).toBeNull();
    expect(rowB.cells[0].deltaPct).toBeCloseTo(20);
  });

  it('ô thiếu ở một bảng → net null, deltaPct null', () => {
    const a = detail('a', 1, items, segments, [{ serviceItemId: 'i1', segmentId: 'sg1', commonPrice: 100 }]);
    const b = detail('b', 2, items, segments, []);
    const result = buildSheetCompare([a, b], 'a');
    const rowB = result.rows.find((r) => r.sheetId === 'b')!;
    expect(rowB.cells[0].net).toBeNull();
    expect(rowB.cells[0].deltaPct).toBeNull();
  });

  it('hoà giá thì mọi dòng cùng được đánh dấu rẻ nhất', () => {
    const a = detail('a', 1, items, segments, [{ serviceItemId: 'i1', segmentId: 'sg1', commonPrice: 100 }]);
    const b = detail('b', 2, items, segments, [{ serviceItemId: 'i1', segmentId: 'sg1', commonPrice: 100 }]);
    const result = buildSheetCompare([a, b], 'a');
    expect(result.cheapest[0]).toEqual([0, 1]);
  });

  it('offer ghi đè giá chung khi tính NET', () => {
    const a = detail('a', 1, items, segments, [
      { serviceItemId: 'i1', segmentId: 'sg1', commonPrice: 100, offerPrice: 80 },
    ]);
    const result = buildSheetCompare([a], 'a');
    expect(result.rows[0].cells[0].net).toBe(80);
  });
});
