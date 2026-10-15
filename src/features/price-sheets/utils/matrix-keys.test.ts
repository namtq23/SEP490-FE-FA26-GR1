import { describe, expect, it } from 'vitest';
import type { PriceSheetRow } from '../services/price-sheet-view.types';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { initialGridState, type GridState } from './grid-nav';
import { matrixKeyCommand, type KeyInput } from './matrix-keys';
import { countByStatus, filterSheetRows } from './sheet-list';
import { versionDiff } from './version-diff';

const k = (key: string, mods: Partial<KeyInput> = {}): KeyInput => ({
  key,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});
const grid: GridState = { ...initialGridState(4, 4), active: { row: 1, col: 1 } };
const edit = { grid, editable: true, canFlag: false };
const locked = { grid, editable: false, canFlag: false };

describe('Phím trong ma trận', () => {
  it('mũi tên / Shift+mũi tên / Tab', () => {
    expect(matrixKeyCommand(k('ArrowRight'), edit)).toEqual({
      kind: 'grid',
      action: { type: 'move', dRow: 0, dCol: 1, extend: false },
    });
    expect(matrixKeyCommand(k('ArrowDown', { shiftKey: true }), edit)).toEqual({
      kind: 'grid',
      action: { type: 'move', dRow: 1, dCol: 0, extend: true },
    });
    expect(matrixKeyCommand(k('Tab', { shiftKey: true }), edit)).toEqual({
      kind: 'grid',
      action: { type: 'tab', back: true },
    });
    const last = { ...edit, grid: { ...grid, active: { row: 3, col: 3 } } };
    expect(matrixKeyCommand(k('Tab'), last)).toBeNull(); // Tab rời lưới ở ô cuối
  });

  it('Enter sửa · gõ số sửa · Shift+Enter chi tiết · khoá thì không sửa', () => {
    expect(matrixKeyCommand(k('Enter'), edit)).toEqual({ kind: 'edit' });
    expect(matrixKeyCommand(k('3'), edit)).toEqual({ kind: 'edit', typed: '3' });
    expect(matrixKeyCommand(k('Enter', { shiftKey: true }), locked)).toEqual({ kind: 'detail' });
    expect(matrixKeyCommand(k('Enter'), locked)).toBeNull();
    expect(matrixKeyCommand(k('3'), locked)).toBeNull();
    expect(matrixKeyCommand(k('Delete'), edit)).toEqual({ kind: 'clear' });
  });

  it('Ctrl+S lưu · Ctrl+A chọn hết · Ctrl+C/V và Alt để trình duyệt / khung PDF xử lý', () => {
    expect(matrixKeyCommand(k('s', { ctrlKey: true }), edit)).toEqual({ kind: 'save' });
    expect(matrixKeyCommand(k('a', { metaKey: true }), locked)).toEqual({
      kind: 'grid',
      action: { type: 'selectAll' },
    });
    expect(matrixKeyCommand(k('v', { ctrlKey: true }), edit)).toBeNull();
    expect(matrixKeyCommand(k('ArrowLeft', { altKey: true }), edit)).toBeNull();
  });

  it('Esc thu vùng chọn; Space gắn ô khi panel trả về mở', () => {
    expect(matrixKeyCommand(k('Escape'), edit)).toBeNull();
    expect(matrixKeyCommand(k('Escape'), { ...edit, grid: { ...grid, anchor: { row: 0, col: 0 } } })).toEqual(
      {
        kind: 'collapse',
      },
    );
    expect(matrixKeyCommand(k(' '), { ...locked, canFlag: true })).toEqual({ kind: 'toggleFlag' });
    expect(matrixKeyCommand(k(' '), locked)).toBeNull();
  });
});

describe('Danh sách bảng giá', () => {
  const row = (id: string, status: PriceSheetRow['sheet']['status'], type = 'hotel', season = 'td26') =>
    ({
      sheet: { id, status, serviceType: type, seasonId: season },
      supplierName: id === 'a' ? 'Furama Resort' : 'Sơn Trà Transport',
      supplierCode: 'X',
      contractCode: id === 'a' ? 'FUR-2026-07' : 'STT-2026-02',
    }) as unknown as PriceSheetRow;
  const rows = [row('a', 'draft'), row('b', 'pending', 'vehicle'), row('c', 'approved', 'hotel', 'tet27')];

  it('lọc tìm/mùa/loại; đếm theo trạng thái trên kết quả đã lọc', () => {
    expect(filterSheetRows(rows, { q: 'fur-2026', season: '', type: '' }).map((r) => r.sheet.id)).toEqual([
      'a',
    ]);
    const hotels = filterSheetRows(rows, { q: '', season: '', type: 'hotel' });
    expect(hotels).toHaveLength(2);
    expect(countByStatus(hotels)).toEqual({
      all: 2,
      draft: 1,
      pending: 0,
      returned: 0,
      approved: 1,
      expired: 0,
    });
    expect(filterSheetRows(rows, { q: '', season: 'tet27', type: '' }).map((r) => r.sheet.id)).toEqual(['c']);
  });
});

describe('So sánh phiên bản', () => {
  it('NET cũ → mới theo từng ô; ô mới thêm; ô trống cả hai bỏ qua', () => {
    const base = {
      items: [{ id: 'i1', name: 'Deluxe' }],
      segments: [
        { id: 's1', name: 'Đông Á' },
        { id: 's2', name: 'Âu–Mỹ–Úc' },
      ],
    } as unknown as PriceSheetDetail;
    const cell = (seg: string, common: number) => ({
      serviceItemId: 'i1',
      segmentId: seg,
      commonPrice: common,
      offerPrice: null,
    });
    const rows = versionDiff(
      { ...base, cells: [cell('s1', 3_250_000)] } as PriceSheetDetail,
      { ...base, cells: [cell('s1', 3_640_000), cell('s2', 3_786_000)] } as PriceSheetDetail,
    );
    expect(rows.map((r) => [r.segmentLabel, r.status, r.oldNet, r.newNet])).toEqual([
      ['Đông Á', 'changed', 3_250_000, 3_640_000],
      ['Âu–Mỹ–Úc', 'new', null, 3_786_000],
    ]);
  });
});
