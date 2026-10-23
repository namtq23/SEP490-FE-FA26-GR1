import { describe, expect, it } from 'vitest';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { PriceCell } from '../services/price-sheet.types';
import {
  columnGroups,
  columnKey,
  columnPatch,
  columnValue,
  hiddenCount,
  hideColumn,
  hideRow,
  hideSegment,
  matrixColumns,
  netFieldOf,
  NO_HIDDEN,
} from './matrix-columns';

const segments = [
  { id: 'ea', code: 'EAST_ASIA', name: 'Đông Á' },
  { id: 'eu', code: 'EU_US', name: 'Âu–Mỹ–Úc' },
] as MarketSegment[];

const cell = (common: number | null, offer: number | null = null) =>
  ({ commonPrice: common, offerPrice: offer }) as PriceCell;

describe('Cột ma trận GC | Offer', () => {
  it('mỗi phân khúc tách sẵn hai cột con, cột đầu đánh dấu nhóm', () => {
    const columns = matrixColumns(segments);
    expect(columns.map((c) => `${c.segment.id}:${c.field}:${c.groupStart}`)).toEqual([
      'ea:commonPrice:true',
      'ea:offerPrice:false',
      'eu:commonPrice:true',
      'eu:offerPrice:false',
    ]);
    expect(columnGroups(columns)).toEqual([
      { segment: segments[0], span: 2 },
      { segment: segments[1], span: 2 },
    ]);
  });

  it('bỏ cột con: biến mất khỏi lưới, tiêu đề phân khúc còn trải 1 cột', () => {
    const columns = matrixColumns(segments);
    const hidden = hideColumn(NO_HIDDEN, columns[1], columns.length);
    const shown = matrixColumns(segments, hidden);
    expect(shown.map((c) => columnKey(c.segment.id, c.field))).toEqual([
      'ea:commonPrice',
      'eu:commonPrice',
      'eu:offerPrice',
    ]);
    expect(columnGroups(shown).map((g) => g.span)).toEqual([1, 2]);
    // Cột con đầu còn hiện của phân khúc vẫn là chỗ vẽ viền tách nhóm.
    expect(shown.map((c) => c.groupStart)).toEqual([true, true, false]);
  });

  it('bỏ cả phân khúc; luôn chừa lại ít nhất một cột và một hàng', () => {
    const columns = matrixColumns(segments);
    const hidden = hideSegment(NO_HIDDEN, 'ea', columns);
    expect(matrixColumns(segments, hidden).map((c) => c.segment.id)).toEqual(['eu', 'eu']);
    expect(hiddenCount(hidden)).toBe(2);
    // Bỏ nốt phân khúc còn lại thì bị bỏ qua — lưới không bao giờ trắng cột.
    const rest = matrixColumns(segments, hidden);
    expect(hideSegment(hidden, 'eu', rest)).toBe(hidden);
    expect(hideColumn({ columns: new Set(), rows: new Set() }, columns[0], 1)).toEqual(NO_HIDDEN);
    expect(hideRow(NO_HIDDEN, 'dlx', 1)).toEqual(NO_HIDDEN);
    expect([...hideRow(NO_HIDDEN, 'dlx', 2).rows]).toEqual(['dlx']);
  });

  it('giá và patch theo đúng cột con, không phải NET', () => {
    const c = cell(3_900_000, 3_640_000);
    expect(columnValue(c, 'commonPrice')).toBe(3_900_000);
    expect(columnValue(c, 'offerPrice')).toBe(3_640_000);
    expect(columnValue(cell(null), 'commonPrice')).toBeNull();
    expect(columnPatch('dlx', 'ea', 'offerPrice', null)).toEqual({
      serviceItemId: 'dlx',
      segmentId: 'ea',
      offerPrice: null,
    });
  });

  it('cột giữ giá NET của ô: offer nếu đã có, ngược lại giá chung', () => {
    expect(netFieldOf(cell(3_900_000, 3_640_000))).toBe('offerPrice');
    expect(netFieldOf(cell(3_900_000))).toBe('commonPrice');
    expect(netFieldOf(undefined)).toBe('commonPrice');
  });
});
