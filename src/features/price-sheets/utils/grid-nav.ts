/**
 * Điều hướng ô trong ma trận giá bằng bàn phím (EXPERIENCE › Interaction Primitives):
 * mũi tên di chuyển · Shift+mũi tên mở rộng vùng chọn · Tab/Shift+Tab sang ô kế (xuống dòng) ·
 * Ctrl+A chọn cả bảng · Esc thu vùng về ô đang chọn. Reducer thuần để test được.
 */
export interface GridPos {
  row: number;
  col: number;
}

export interface GridState {
  rows: number;
  cols: number;
  active: GridPos;
  /** Góc neo của vùng chọn (null = chỉ một ô). */
  anchor: GridPos | null;
}

export type GridAction =
  | { type: 'move'; dRow: number; dCol: number; extend?: boolean }
  | { type: 'tab'; back?: boolean }
  | { type: 'goto'; pos: GridPos; extend?: boolean }
  | { type: 'selectAll' }
  | { type: 'collapse' }
  | { type: 'resize'; rows: number; cols: number };

export interface GridRange {
  r0: number;
  r1: number;
  c0: number;
  c1: number;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function clampPos(pos: GridPos, rows: number, cols: number): GridPos {
  return { row: clamp(pos.row, 0, Math.max(rows - 1, 0)), col: clamp(pos.col, 0, Math.max(cols - 1, 0)) };
}

export function initialGridState(rows: number, cols: number): GridState {
  return { rows, cols, active: { row: 0, col: 0 }, anchor: null };
}

export function gridReducer(state: GridState, action: GridAction): GridState {
  const { rows, cols } = state;
  switch (action.type) {
    case 'move': {
      const next = clampPos(
        { row: state.active.row + action.dRow, col: state.active.col + action.dCol },
        rows,
        cols,
      );
      if (action.extend) return { ...state, active: next, anchor: state.anchor ?? state.active };
      return { ...state, active: next, anchor: null };
    }
    case 'tab': {
      const index = state.active.row * cols + state.active.col + (action.back ? -1 : 1);
      const bounded = clamp(index, 0, rows * cols - 1);
      return { ...state, active: { row: Math.floor(bounded / cols), col: bounded % cols }, anchor: null };
    }
    case 'goto': {
      const next = clampPos(action.pos, rows, cols);
      if (action.extend) return { ...state, active: next, anchor: state.anchor ?? state.active };
      return { ...state, active: next, anchor: null };
    }
    case 'selectAll':
      return { ...state, anchor: { row: 0, col: 0 }, active: { row: rows - 1, col: cols - 1 } };
    case 'collapse':
      return { ...state, anchor: null };
    case 'resize':
      return {
        rows: action.rows,
        cols: action.cols,
        active: clampPos(state.active, action.rows, action.cols),
        anchor: state.anchor ? clampPos(state.anchor, action.rows, action.cols) : null,
      };
  }
}

/** Ô cuối (Tab) / ô đầu (Shift+Tab): để Tab rời khỏi lưới thay vì kẹt lại. */
export function isTabEdge(state: GridState, back: boolean): boolean {
  const index = state.active.row * state.cols + state.active.col;
  return back ? index <= 0 : index >= state.rows * state.cols - 1;
}

export function rangeOf(state: Pick<GridState, 'active' | 'anchor'>): GridRange {
  const a = state.anchor ?? state.active;
  const b = state.active;
  return {
    r0: Math.min(a.row, b.row),
    r1: Math.max(a.row, b.row),
    c0: Math.min(a.col, b.col),
    c1: Math.max(a.col, b.col),
  };
}

export function inRange(range: GridRange, pos: GridPos): boolean {
  return pos.row >= range.r0 && pos.row <= range.r1 && pos.col >= range.c0 && pos.col <= range.c1;
}

export function rangeSize(range: GridRange): number {
  return (range.r1 - range.r0 + 1) * (range.c1 - range.c0 + 1);
}

export function rangePositions(range: GridRange): GridPos[] {
  const out: GridPos[] = [];
  for (let row = range.r0; row <= range.r1; row += 1) {
    for (let col = range.c0; col <= range.c1; col += 1) out.push({ row, col });
  }
  return out;
}

/** Phím mũi tên → bước di chuyển. */
export const ARROW_STEPS: Record<string, { dRow: number; dCol: number }> = {
  ArrowUp: { dRow: -1, dCol: 0 },
  ArrowDown: { dRow: 1, dCol: 0 },
  ArrowLeft: { dRow: 0, dCol: -1 },
  ArrowRight: { dRow: 0, dCol: 1 },
};
