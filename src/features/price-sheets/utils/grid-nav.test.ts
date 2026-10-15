import { describe, expect, it } from 'vitest';
import {
  gridReducer,
  initialGridState,
  inRange,
  isTabEdge,
  rangeOf,
  rangePositions,
  rangeSize,
  type GridState,
} from './grid-nav';

const at = (row: number, col: number): GridState => ({ ...initialGridState(4, 4), active: { row, col } });

describe('Điều hướng ô bằng bàn phím', () => {
  it('mũi tên di chuyển và dừng ở mép bảng', () => {
    let s = initialGridState(4, 4);
    s = gridReducer(s, { type: 'move', dRow: 0, dCol: 1 });
    expect(s.active).toEqual({ row: 0, col: 1 });
    s = gridReducer(s, { type: 'move', dRow: -1, dCol: 0 });
    expect(s.active).toEqual({ row: 0, col: 1 });
    s = gridReducer(at(3, 3), { type: 'move', dRow: 1, dCol: 1 });
    expect(s.active).toEqual({ row: 3, col: 3 });
  });

  it('Shift+mũi tên mở rộng vùng chọn từ ô neo; mũi tên thường thu vùng', () => {
    let s = gridReducer(at(0, 0), { type: 'move', dRow: 0, dCol: 1, extend: true });
    s = gridReducer(s, { type: 'move', dRow: 0, dCol: 1, extend: true });
    s = gridReducer(s, { type: 'move', dRow: 0, dCol: 1, extend: true });
    expect(s.anchor).toEqual({ row: 0, col: 0 });
    expect(rangeOf(s)).toEqual({ r0: 0, r1: 0, c0: 0, c1: 3 });
    expect(rangeSize(rangeOf(s))).toBe(4);
    s = gridReducer(s, { type: 'move', dRow: 1, dCol: 0 });
    expect(s.anchor).toBeNull();
    expect(rangeSize(rangeOf(s))).toBe(1);
  });

  it('vùng chọn ngược chiều vẫn chuẩn hoá về góc trên trái', () => {
    const s: GridState = { ...at(1, 0), anchor: { row: 2, col: 2 } };
    const r = rangeOf(s);
    expect(r).toEqual({ r0: 1, r1: 2, c0: 0, c1: 2 });
    expect(inRange(r, { row: 2, col: 1 })).toBe(true);
    expect(inRange(r, { row: 0, col: 1 })).toBe(false);
    expect(rangePositions(r)).toHaveLength(6);
  });

  it('Tab sang phải, cuối hàng xuống đầu hàng sau; Shift+Tab ngược lại', () => {
    let s = gridReducer(at(0, 3), { type: 'tab' });
    expect(s.active).toEqual({ row: 1, col: 0 });
    s = gridReducer(s, { type: 'tab', back: true });
    expect(s.active).toEqual({ row: 0, col: 3 });
    expect(isTabEdge(at(3, 3), false)).toBe(true);
    expect(isTabEdge(at(0, 0), true)).toBe(true);
    expect(isTabEdge(at(1, 2), false)).toBe(false);
  });

  it('Ctrl+A chọn cả bảng; Esc thu vùng; đổi kích thước giữ ô trong bảng', () => {
    let s = gridReducer(at(1, 1), { type: 'selectAll' });
    expect(rangeOf(s)).toEqual({ r0: 0, r1: 3, c0: 0, c1: 3 });
    s = gridReducer(s, { type: 'collapse' });
    expect(s.anchor).toBeNull();
    s = gridReducer(s, { type: 'resize', rows: 2, cols: 2 });
    expect(s.active).toEqual({ row: 1, col: 1 });
  });

  it('bấm chuột (goto) và Shift+click mở rộng', () => {
    let s = gridReducer(at(0, 0), { type: 'goto', pos: { row: 2, col: 1 } });
    expect(s.active).toEqual({ row: 2, col: 1 });
    s = gridReducer(s, { type: 'goto', pos: { row: 3, col: 3 }, extend: true });
    expect(rangeOf(s)).toEqual({ r0: 2, r1: 3, c0: 1, c1: 3 });
  });
});
