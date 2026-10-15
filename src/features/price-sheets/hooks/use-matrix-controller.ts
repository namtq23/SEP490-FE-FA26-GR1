import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { formatAmount } from '@/lib/format';
import { netPrice } from '../utils/cell-price';
import { clearPatch } from '../utils/draft-overlay';
import { gridReducer, initialGridState, rangeOf, rangePositions, type GridPos } from '../utils/grid-nav';
import { matrixKeyCommand } from '../utils/matrix-keys';
import { netPatch, parsePriceText } from '../utils/matrix-clipboard';
import type { CommitMove, EditingState, MatrixControllerOptions } from './matrix-controller.types';
import { useMatrixClipboard } from './use-matrix-clipboard';

export type { CommitMove, EditingState, MatrixControllerOptions } from './matrix-controller.types';

/** Bộ điều khiển ma trận: chọn ô/vùng, sửa tại chỗ, bàn phím, chép/dán (EXPERIENCE › Ma trận giá). */
export function useMatrixController(opts: MatrixControllerOptions) {
  const { items, segments, currency, cellAt, editable } = opts;
  const [grid, dispatch] = useReducer(gridReducer, initialGridState(items.length, segments.length));
  const [editing, setEditing] = useState<EditingState | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const dragging = useRef(false);

  useEffect(
    () => dispatch({ type: 'resize', rows: items.length, cols: segments.length }),
    [items.length, segments.length],
  );

  const cellOf = useCallback(
    (pos: GridPos) => {
      const item = items[pos.row];
      const seg = segments[pos.col];
      return item && seg ? { item, seg, cell: cellAt(item.id, seg.id) } : null;
    },
    [items, segments, cellAt],
  );

  // Ô đang chọn luôn giữ focus khi lưới đang được thao tác.
  useEffect(() => {
    const root = gridRef.current;
    if (!root || editing) return;
    if (!refocus.current && !root.contains(document.activeElement)) return;
    refocus.current = false;
    root
      .querySelector<HTMLElement>(`[data-row="${grid.active.row}"][data-col="${grid.active.col}"]`)
      ?.focus();
  }, [grid.active, editing]);

  useEffect(() => {
    const up = () => (dragging.current = false);
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  const startEdit = useCallback(
    (pos: GridPos, typed?: string) => {
      if (!editable || !cellOf(pos)) return;
      const net = netPrice(cellOf(pos)?.cell);
      dispatch({ type: 'goto', pos });
      setEditing({
        pos,
        text: typed ?? (net === null ? '' : formatAmount(net, currency)),
        selectAll: typed === undefined,
      });
    },
    [editable, cellOf, currency],
  );

  const cancelEdit = useCallback(() => {
    refocus.current = true;
    setEditing(null);
  }, []);

  const commitEdit = useCallback(
    (move: CommitMove) => {
      if (!editing) return;
      const target = cellOf(editing.pos);
      if (!target) return cancelEdit();
      const text = editing.text.trim();
      const parsed = text === '' ? ({ ok: true, value: null } as const) : parsePriceText(text, currency);
      if (!parsed.ok) {
        if (move === 'none') return cancelEdit();
        setEditing({ ...editing, error: parsed.message });
        return;
      }
      if (parsed.value !== netPrice(target.cell))
        opts.onEdit?.([netPatch(target.item.id, target.seg.id, target.cell, parsed.value)]);
      refocus.current = true;
      setEditing(null);
      if (move === 'down') dispatch({ type: 'move', dRow: 1, dCol: 0 });
      if (move === 'right' || move === 'left') dispatch({ type: 'tab', back: move === 'left' });
    },
    [editing, cellOf, currency, cancelEdit, opts],
  );

  const setEditText = useCallback(
    (text: string) => setEditing((e) => (e ? { ...e, text, error: undefined } : e)),
    [],
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (editing || (e.target as HTMLElement).closest('input, textarea, button')) return;
      const cmd = matrixKeyCommand(e, { grid, editable, canFlag: !!opts.onToggleFlag });
      if (!cmd) return;
      e.preventDefault();
      const range = rangeOf(grid);
      switch (cmd.kind) {
        case 'grid':
          return dispatch(cmd.action);
        case 'save':
          return opts.onSave?.();
        case 'detail':
          return opts.onDetail?.(grid.active);
        case 'edit':
          return startEdit(grid.active, cmd.typed);
        case 'collapse':
          e.stopPropagation();
          return dispatch({ type: 'collapse' });
        case 'toggleFlag':
          return opts.onToggleFlag?.(rangePositions(range));
        case 'clear': {
          const patches = rangePositions(range)
            .map(cellOf)
            .filter((t) => t && netPrice(t.cell) !== null)
            .map((t) => clearPatch(t!.item.id, t!.seg.id));
          if (patches.length) opts.onEdit?.(patches);
        }
      }
    },
    [editing, grid, editable, opts, startEdit, cellOf],
  );

  const { onCopy, onPaste } = useMatrixClipboard({
    editing: !!editing,
    editable,
    grid,
    items,
    segments,
    currency,
    cellAt,
    cellOf,
    onEdit: opts.onEdit,
    onPasteBlock: opts.onPasteBlock,
    startEdit,
  });

  const cellMouseDown = useCallback((pos: GridPos, e: MouseEvent) => {
    if (e.button !== 0) return;
    dragging.current = true;
    dispatch({ type: 'goto', pos, extend: e.shiftKey });
  }, []);

  /** Nhảy tới ô (ô trống kế tiếp, ô bị gắn, ô lệch) và đặt focus vào lưới. */
  const jumpTo = useCallback((pos: GridPos) => {
    refocus.current = true;
    setEditing(null);
    dispatch({ type: 'goto', pos });
  }, []);

  const cellMouseEnter = useCallback((pos: GridPos) => {
    if (dragging.current) dispatch({ type: 'goto', pos, extend: true });
  }, []);

  return {
    grid,
    dispatch,
    range: rangeOf(grid),
    editing,
    startEdit,
    jumpTo,
    setEditText,
    commitEdit,
    cancelEdit,
    gridRef,
    gridHandlers: { onKeyDown, onCopy, onPaste },
    cellMouseDown,
    cellMouseEnter,
  };
}

export type MatrixController = ReturnType<typeof useMatrixController>;
