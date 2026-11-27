import { describe, expect, it } from 'vitest';
import type { HotelRoomType } from '@/features/suppliers/services/service-item.types';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { PriceCell } from '../services/price-sheet.types';
import { netPrice, offerAboveCommonPct, validatePriceInput } from './cell-price';
import { detectConflicts } from './conflicts';
import { copySeasonCells, isValidCopyPercent } from './copy-season';
import { countDiff, sortDiffRows } from './sheet-diff';
import { buildSheetGrid, parseSheetGrid } from './sheet-excel';
import { sheetProgress, sigmaOf } from './sheet-progress';
import { canSubmitPriceSheetDirect } from '@/lib/permissions';
import { canSubmitSheet, submitLabel } from './sheet-status';

function cell(
  id: string,
  item: string,
  seg: string,
  common: number | null,
  extra: Partial<PriceCell> = {},
): PriceCell {
  return {
    id,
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

describe('Giá NET và nhập giá', () => {
  it('NET = offer nếu có, ngược lại giá chung', () => {
    expect(netPrice(cell('a', 'i', 's', 4_600_000, { offerPrice: 4_250_000 }))).toBe(4_250_000);
    expect(netPrice(cell('a', 'i', 's', 4_600_000))).toBe(4_600_000);
    expect(netPrice(cell('a', 'i', 's', null))).toBeNull();
  });

  it('offer > giá chung → % cảnh báo', () => {
    expect(offerAboveCommonPct(cell('a', 'i', 's', 8_200_000, { offerPrice: 9_250_000 }))).toBeCloseTo(
      12.8,
      1,
    );
    expect(offerAboveCommonPct(cell('a', 'i', 's', 4_600_000, { offerPrice: 4_250_000 }))).toBeNull();
  });

  it('chặn chữ, số âm, số 0, USD quá 2 số lẻ', () => {
    expect(validatePriceInput('3.640.000', 'VND')).toEqual({ ok: true, value: 3_640_000 });
    expect(validatePriceInput('14,50', 'USD')).toEqual({ ok: true, value: 14.5 });
    expect(validatePriceInput('abc', 'VND').ok).toBe(false);
    expect(validatePriceInput(-5, 'VND').ok).toBe(false);
    expect(validatePriceInput('0', 'VND').ok).toBe(false);
    expect(validatePriceInput(14.555, 'USD').ok).toBe(false);
  });
});

describe('Tiến độ và Σ', () => {
  it('tiến độ x/y ô = số ô có giá / (mục × phân khúc)', () => {
    const cells = [cell('1', 'r1', 's1', 100), cell('2', 'r1', 's2', null), cell('3', 'r2', 's1', 200)];
    const p = sheetProgress(cells, ['r1', 'r2'], ['s1', 's2']);
    expect(p).toMatchObject({ filled: 2, total: 4, pct: 50 });
    expect(p.missing).toHaveLength(2);
  });

  it('Σ vùng chọn: tổng, min, max', () => {
    const s = sigmaOf([cell('1', 'a', 'b', 3_250_000), cell('2', 'a', 'c', 4_186_000), undefined]);
    expect(s).toEqual({ count: 3, sum: 7_436_000, min: 3_250_000, max: 4_186_000 });
  });
});

describe('Sao chép mùa ±%', () => {
  it('+12%: làm tròn nghìn đồng, giữ FOC', () => {
    const src = [
      cell('1', 'deluxe', 'ea', 3_250_000, { singleSupplement: 1_234_567, focPolicy: { paid: 15, free: 1 } }),
    ];
    const [p] = copySeasonCells(src, 12);
    expect(p.commonPrice).toBe(3_640_000);
    expect(p.singleSupplement).toBe(1_383_000); // 1.382.715 → 1.383.000
    expect(p.focPolicy).toEqual({ paid: 15, free: 1 });
  });

  it('+5% USD làm tròn 0,5', () => {
    const [p] = copySeasonCells([cell('1', 'set', 'ea', 12, { currency: 'USD' })], 5);
    expect(p.commonPrice).toBe(12.5); // 12,6 → 12,5
  });

  it('khoảng % hợp lệ −50…+100, bước 0,5', () => {
    expect(isValidCopyPercent(12)).toBe(true);
    expect(isValidCopyPercent(2.5)).toBe(true);
    expect(isValidCopyPercent(2.3)).toBe(false);
    expect(isValidCopyPercent(150)).toBe(false);
  });
});

describe('Cờ chênh lệch khi duyệt', () => {
  it('lệch > 20% so với mùa trước hoặc offer > giá chung', () => {
    const prev = [cell('p1', 'suite', 'eu', 6_000_000), cell('p2', 'deluxe', 'eu', 3_380_000)];
    const now = [
      cell('n1', 'suite', 'eu', 7_440_000),
      cell('n2', 'deluxe', 'eu', 3_786_000),
      cell('n3', 'villa', 'eu', 8_200_000, { offerPrice: 9_250_000 }),
    ];
    const flags = detectConflicts(now, prev);
    expect(flags.get('n1')?.[0]).toMatchObject({ kind: 'deviation', deviationPct: 24 });
    expect(flags.has('n2')).toBe(false);
    expect(flags.get('n3')?.[0].kind).toBe('offer_above_common');
  });
});

describe('Gửi duyệt', () => {
  const full = { filled: 16, total: 16, pct: 100, missing: [] };
  it('đủ ô và HĐ hiệu lực → gửi được', () => {
    expect(canSubmitSheet({ status: 'draft' }, full, 'active', 'FUR-2026-07')).toEqual({ ok: true });
  });
  it('thiếu ô / HĐ đang đàm phán / bảng khoá → lý do', () => {
    expect(canSubmitSheet({ status: 'draft' }, { ...full, filled: 13 }, 'active', 'X')).toEqual({
      ok: false,
      reason: 'Còn 3 ô chưa có giá',
    });
    expect(canSubmitSheet({ status: 'draft' }, full, 'negotiating', 'STT-2026-02')).toEqual({
      ok: false,
      reason: 'HĐ STT-2026-02 đang đàm phán — chưa gửi duyệt được',
    });
    expect(canSubmitSheet({ status: 'pending' }, full, 'active', 'X').ok).toBe(false);
  });
  it('có quyền gửi thẳng: nút đọc là "Gửi & áp dụng" (mọi loại dịch vụ)', () => {
    expect(submitLabel(true, false)).toBe('Gửi & áp dụng');
    expect(submitLabel(true, true)).toBe('Gửi & áp dụng');
  });
  it('bị Quản trị bớt quyền gửi thẳng: qua hàng đợi duyệt', () => {
    expect(submitLabel(false, false)).toBe('Gửi duyệt');
    expect(submitLabel(false, true)).toBe('Gửi duyệt lại');
  });
  it('quyền gửi thẳng theo mã quyền BE, mock theo vai trò', () => {
    const staff = { id: 's1', role: 'staff' as const };
    expect(canSubmitPriceSheetDirect(staff, ['price_sheet.manage', 'price_sheet.submit_direct'])).toBe(true);
    expect(canSubmitPriceSheetDirect(staff, ['price_sheet.manage'])).toBe(false);
    expect(canSubmitPriceSheetDirect(staff, null)).toBe(true);
    expect(canSubmitPriceSheetDirect({ id: 's2', role: 'seller' as const }, null)).toBe(false);
  });
});

describe('Excel bảng giá', () => {
  const items: HotelRoomType[] = [
    {
      id: 'r1',
      supplierId: 's',
      code: 'DLX',
      name: 'Deluxe Garden',
      type: 'hotel',
      isRoh: true,
      capacity: 2,
      active: true,
      sortOrder: 1,
    },
    {
      id: 'r2',
      supplierId: 's',
      code: 'OSU',
      name: 'Ocean Suite',
      type: 'hotel',
      isRoh: false,
      capacity: 3,
      active: true,
      sortOrder: 2,
    },
  ];
  const segments = [
    { id: 'ea', code: 'EAST_ASIA', name: 'Đông Á' },
    { id: 'eu', code: 'EU_US', name: 'Âu–Mỹ–Úc' },
  ] as MarketSegment[];
  const cells = [cell('c1', 'r1', 'ea', 3_640_000), cell('c2', 'r1', 'eu', 3_786_000)];

  it('xuất dạng bảng: tiêu đề + mục × phân khúc, giá là số', () => {
    const grid = buildSheetGrid(items, segments, cells);
    expect(grid).toHaveLength(1 + 4);
    expect(grid[1].slice(0, 5)).toEqual(['DLX', 'Deluxe Garden', 'EAST_ASIA', 'Đông Á', 3_640_000]);
  });

  it('nhập lại → diff cũ→mới và lỗi theo dòng', () => {
    const grid = [
      ['Mã dịch vụ'],
      ['DLX', '', 'EAST_ASIA', '', '3700000'],
      ['DLX', '', 'EU_US', '', '3786000'],
      ['Ocean Suit', '', 'EAST_ASIA', '', '7600000'],
      ['OSU', '', 'EU_US', '', 'abc'],
      ['OSU', '', 'EAST_ASIA', '', '7.600.000', '', '', '15+1'],
      ['DLX', '', 'EAST_ASIA', '', '3800000'],
      ['OSU', '', 'XX', '', '1'],
    ];
    const rows = parseSheetGrid(grid, { items, segments, cells, currency: 'VND' });
    expect(rows.map((r) => r.status)).toEqual([
      'changed',
      'unchanged',
      'error',
      'error',
      'new',
      'error',
      'error',
    ]);
    expect(rows[0]).toMatchObject({ oldNet: 3_640_000, newNet: 3_700_000 });
    expect(rows[2].error).toBe("Dòng 4: 'Ocean Suit' không tồn tại");
    expect(rows[3].error).toBe('Dòng 5: giá không hợp lệ');
    expect(rows[5].error).toBe('Dòng 7: trùng dòng 2');
    expect(rows[6].error).toBe("Dòng 8: mã phân khúc 'XX' không tồn tại");
    expect(rows[4].patch?.focPolicy).toEqual({ paid: 15, free: 1 });
    expect(countDiff(rows)).toEqual({ changed: 1, new: 1, unchanged: 1, error: 4 });
    expect(sortDiffRows(rows)[0].status).toBe('error');
  });
});
