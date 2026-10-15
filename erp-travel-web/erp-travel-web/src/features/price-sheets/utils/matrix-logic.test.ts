import { describe, expect, it } from 'vitest';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { HotelRoomType, VehicleRoute } from '@/features/suppliers/services/service-item.types';
import type { PriceCell } from '../services/price-sheet.types';
import { buildCellFlags, countConflicts } from './cell-flags';
import { cellAriaLabel, cellSummary, deviationText, itemDetail } from './cell-display';
import { addToDraft, cellKey, inversePatches, mergeCell, settleDraft } from './draft-overlay';
import { parseClipboardGrid, parsePriceText, pasteToDiff, toTsv } from './matrix-clipboard';
import { nextEmptyPos, rangeSigma } from './sheet-progress';

const room = (id: string, name: string, sortOrder: number): HotelRoomType => ({
  id,
  supplierId: 's',
  code: id.toUpperCase(),
  name,
  type: 'hotel',
  isRoh: sortOrder === 1,
  capacity: 2,
  active: true,
  sortOrder,
});
const items = [room('dlx', 'Deluxe Garden', 1), room('ost', 'Ocean Studio', 2)];
const segments = [
  { id: 'ea', code: 'EAST_ASIA', name: 'Đông Á' },
  { id: 'eu', code: 'EU_US', name: 'Âu–Mỹ–Úc' },
] as MarketSegment[];

function cell(item: string, seg: string, common: number | null, extra: Partial<PriceCell> = {}): PriceCell {
  return {
    id: `${item}-${seg}`,
    sheetId: 'sh',
    serviceItemId: item,
    segmentId: seg,
    currency: 'VND',
    commonPrice: common,
    offerPrice: null,
    singleSupplement: null,
    focPolicy: null,
    extraKmPrice: null,
    ...extra,
  };
}
const cells = [
  cell('dlx', 'ea', 3_900_000, {
    offerPrice: 3_640_000,
    singleSupplement: 1_200_000,
    focPolicy: { paid: 15, free: 1 },
  }),
  cell('dlx', 'eu', 4_186_000),
];
const byKey = new Map(cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]));
const cellAt = (i: string, s: string) => byKey.get(cellKey(i, s));

describe('Σ vùng chọn', () => {
  it('cộng NET các ô có giá trong vùng, bỏ ô trống', () => {
    const s = rangeSigma({ r0: 0, r1: 1, c0: 0, c1: 1 }, ['dlx', 'ost'], ['ea', 'eu'], cellAt);
    expect(s).toEqual({ count: 4, sum: 7_826_000, min: 3_640_000, max: 4_186_000 });
  });

  it('ô trống kế tiếp theo thứ tự đọc, quay vòng', () => {
    const empty = (r: number, c: number) => !cellAt(['dlx', 'ost'][r], ['ea', 'eu'][c]);
    expect(nextEmptyPos({ row: 0, col: 0 }, 2, 2, empty)).toEqual({ row: 1, col: 0 });
    expect(nextEmptyPos({ row: 1, col: 1 }, 2, 2, empty)).toEqual({ row: 1, col: 0 });
    expect(nextEmptyPos({ row: 0, col: 0 }, 2, 2, () => false)).toBeNull();
  });
});

describe('Dán khối từ clipboard', () => {
  it('tách TSV, bỏ dòng trống cuối của Excel', () => {
    expect(parseClipboardGrid('3640000\t4186000\r\n4480000\t5152000\r\n')).toEqual([
      ['3640000', '4186000'],
      ['4480000', '5152000'],
    ]);
    expect(parseClipboardGrid('  \n')).toEqual([]);
  });

  it('đọc giá thô và vi-VN theo tiền tệ', () => {
    expect(parsePriceText('3.640.000', 'VND')).toEqual({ ok: true, value: 3_640_000 });
    expect(parsePriceText('3640000', 'VND')).toEqual({ ok: true, value: 3_640_000 });
    expect(parsePriceText('14.5', 'USD')).toEqual({ ok: true, value: 14.5 });
    expect(parsePriceText('14,50', 'USD')).toEqual({ ok: true, value: 14.5 });
    expect(parsePriceText('abc', 'VND').ok).toBe(false);
  });

  it('dán 2×2 từ ô đầu: sửa NET (offer nếu có), ô mới, lỗi giá và ngoài ma trận', () => {
    const grid = parseClipboardGrid('3700000\t4186000\tx\nabc\t5.152.000');
    const rows = pasteToDiff(grid, { row: 0, col: 0 }, { items, segments, currency: 'VND', cellAt });
    expect(rows.map((r) => r.status)).toEqual(['changed', 'unchanged', 'error', 'error', 'new']);
    expect(rows[0].patch).toEqual({ serviceItemId: 'dlx', segmentId: 'ea', offerPrice: 3_700_000 });
    expect(rows[0]).toMatchObject({ oldNet: 3_640_000, newNet: 3_700_000 });
    expect(rows[2].error).toContain('nằm ngoài ma trận');
    expect(rows[3].error).toBe("Dòng 2: 'abc' — giá phải là số lớn hơn 0");
    expect(rows[4].patch).toEqual({ serviceItemId: 'ost', segmentId: 'eu', commonPrice: 5_152_000 });
  });

  it('chép vùng ra TSV (giá là số thô)', () => {
    expect(
      toTsv([
        [3_640_000, null],
        [14.5, 2],
      ]),
    ).toBe('3640000\t\n14.5\t2');
  });
});

describe('Bản nháp cục bộ và hoàn tác', () => {
  const sheet = { id: 'sh', currency: 'VND' as const };
  it('nháp đè lên ô đã lưu; ô chưa có tạo ô ảo', () => {
    const merged = mergeCell(sheet, cells[0], {
      serviceItemId: 'dlx',
      segmentId: 'ea',
      offerPrice: 3_600_000,
    });
    expect(merged).toMatchObject({
      commonPrice: 3_900_000,
      offerPrice: 3_600_000,
      singleSupplement: 1_200_000,
    });
    const fresh = mergeCell(sheet, undefined, {
      serviceItemId: 'ost',
      segmentId: 'ea',
      commonPrice: 4_480_000,
    });
    expect(fresh).toMatchObject({ sheetId: 'sh', commonPrice: 4_480_000, offerPrice: null });
  });

  it('gộp patch cùng ô; lưu xong chỉ bỏ patch không đổi trong lúc lưu', () => {
    let draft = addToDraft({}, { serviceItemId: 'dlx', segmentId: 'ea', commonPrice: 1 });
    draft = addToDraft(draft, { serviceItemId: 'dlx', segmentId: 'ea', note: 'x' });
    expect(draft['dlx:ea']).toEqual({ serviceItemId: 'dlx', segmentId: 'ea', commonPrice: 1, note: 'x' });
    const snapshot = { ...draft };
    const later = addToDraft(draft, { serviceItemId: 'ost', segmentId: 'eu', commonPrice: 2 });
    expect(Object.keys(settleDraft(later, snapshot))).toEqual(['ost:eu']);
  });

  it('patch đảo ngược trả giá trị cũ của đúng các trường bị đổi', () => {
    const inv = inversePatches(cellAt, [
      { serviceItemId: 'dlx', segmentId: 'ea', offerPrice: 1 },
      { serviceItemId: 'ost', segmentId: 'ea', commonPrice: 2 },
    ]);
    expect(inv).toEqual([
      { serviceItemId: 'dlx', segmentId: 'ea', offerPrice: 3_640_000 },
      { serviceItemId: 'ost', segmentId: 'ea', commonPrice: null },
    ]);
  });
});

describe('Hiển thị ô theo loại dịch vụ', () => {
  it('khách sạn: ô gọn 2 dòng (GC + %, PT đơn · FOC), bản đầy đủ cho tooltip/ARIA', () => {
    const summary = cellSummary(cells[0], items[0]);
    expect(summary.lines.map((l) => l.text)).toEqual(['GC 3.900.000 · −6,7%', 'PT đơn 1.200.000 · FOC 15+1']);
    expect(summary.details).toEqual([
      'Giá chung 3.900.000 · −6,7%',
      'Phụ thu phòng đơn 1.200.000',
      'FOC 15+1',
    ]);
    expect(cellAriaLabel(items[0], 'Đông Á', cells[0], ['lệch +24%'])).toBe(
      'Deluxe Garden × Đông Á: 3.640.000 đồng mỗi phòng mỗi đêm, lệch +24%',
    );
    expect(cellAriaLabel(items[1], 'Đông Á', undefined)).toBe('Ocean Studio × Đông Á: chưa có giá');
  });

  it('không bao giờ quá 2 dòng phụ; ô chỉ có giá chung thì không có dòng phụ', () => {
    for (const c of cells) expect(cellSummary(c, items[0]).lines.length).toBeLessThanOrEqual(2);
    expect(cellSummary(cell('ost', 'ea', 5_000_000), items[1])).toEqual({ lines: [], details: [] });
  });

  it('offer > giá chung: dòng 1 cảnh báo, chi tiết nói rõ', () => {
    const summary = cellSummary(cell('dlx', 'ea', 8_120_000, { offerPrice: 8_450_000 }), items[0]);
    expect(summary.lines[0]).toEqual({ text: 'GC 8.120.000 · +4,1%', tone: 'warning' });
    expect(summary.details[0]).toBe('Offer cao hơn giá chung 4% (giá chung 8.120.000)');
  });

  it('ô lệch: ngắn ở Trình nhập, kèm giá mùa trước ở Màn duyệt', () => {
    const dev = { pct: 37.2, previousNet: 3_250_000 };
    expect(deviationText(dev, 'VND')).toBe('lệch +37% so với mùa trước');
    expect(deviationText(dev, 'VND', 'Thu–Đông 2025', true)).toBe(
      'lệch +37% so với Thu–Đông 2025 (3.250.000)',
    );
  });

  it('xe: km phát sinh và chi tiết tuyến', () => {
    const route: VehicleRoute = {
      id: 'r',
      supplierId: 's',
      code: 'DN-HA',
      name: 'Đà Nẵng → Hội An',
      type: 'vehicle',
      standardKm: 30,
      standardHours: 1,
      seats: 29,
      active: true,
      sortOrder: 1,
    };
    expect(cellSummary(cell('r', 'ea', 1_200_000, { extraKmPrice: 18_000 }), route).lines[0].text).toBe(
      'Km phát sinh 18.000 ₫/km',
    );
    expect(itemDetail(route)).toBe('30 km · 1 giờ · 29 chỗ');
  });
});

describe('Cờ ô', () => {
  it('lệch >20% so với mùa trước, offer > chung, ô bị gắn khi trả về', () => {
    const now = [cell('dlx', 'ea', 8_250_000), cell('dlx', 'eu', 8_120_000, { offerPrice: 8_450_000 })];
    const prev = [cell('dlx', 'ea', 6_653_000)];
    const flags = buildCellFlags(now, prev, ['dlx-eu']);
    expect(flags.get('dlx:ea')?.deviation?.pct).toBeCloseTo(24, 0);
    expect(flags.get('dlx:eu')).toMatchObject({ flagged: true });
    expect(flags.get('dlx:eu')?.offerAbove).toBeCloseTo(4.06, 1);
    expect(countConflicts(flags)).toBe(2);
  });
});
