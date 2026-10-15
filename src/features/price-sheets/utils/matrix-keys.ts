import { ARROW_STEPS, isTabEdge, type GridAction, type GridState } from './grid-nav';

/**
 * Phím trong ma trận → lệnh (EXPERIENCE › Interaction Primitives). Thuần để test;
 * hook `useMatrixController` thực hiện lệnh. null = để trình duyệt xử lý (vd Tab ra khỏi lưới, Ctrl+C/V).
 */
export type MatrixCommand =
  | { kind: 'grid'; action: GridAction }
  | { kind: 'save' }
  | { kind: 'detail' }
  | { kind: 'edit'; typed?: string }
  | { kind: 'collapse' }
  | { kind: 'toggleFlag' }
  | { kind: 'clear' };

export interface KeyInput {
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export function matrixKeyCommand(
  e: KeyInput,
  s: { grid: GridState; editable: boolean; canFlag: boolean },
): MatrixCommand | null {
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (mod && key === 's') return { kind: 'save' };
  if (mod && key === 'a') return { kind: 'grid', action: { type: 'selectAll' } };
  if (mod || e.altKey) return null; // Ctrl+C/V qua sự kiện copy/paste; Alt+←/→, Alt+P cho khung PDF.
  const step = ARROW_STEPS[e.key];
  if (step) return { kind: 'grid', action: { type: 'move', ...step, extend: e.shiftKey } };
  if (e.key === 'Tab')
    return isTabEdge(s.grid, e.shiftKey) ? null : { kind: 'grid', action: { type: 'tab', back: e.shiftKey } };
  if (e.key === 'Enter' && e.shiftKey) return { kind: 'detail' };
  if ((e.key === 'Enter' || e.key === 'F2') && s.editable) return { kind: 'edit' };
  if (e.key === 'Escape') return s.grid.anchor ? { kind: 'collapse' } : null;
  if (e.key === ' ') return s.canFlag ? { kind: 'toggleFlag' } : null;
  if ((e.key === 'Delete' || e.key === 'Backspace') && s.editable) return { kind: 'clear' };
  if (s.editable && e.key.length === 1) return { kind: 'edit', typed: e.key };
  return null;
}
