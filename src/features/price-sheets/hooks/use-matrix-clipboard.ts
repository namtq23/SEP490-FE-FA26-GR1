import { useCallback, type ClipboardEvent } from 'react';
import { toast } from 'sonner';
import type { Currency, Id } from '@/types/common';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import { rangeOf, type GridPos, type GridState } from '../utils/grid-nav';
import { columnValue, type MatrixColumn } from '../utils/matrix-columns';
import { parseClipboardGrid, pasteToDiff, toTsv } from '../utils/matrix-clipboard';
import type { DiffRow } from '../utils/sheet-diff';

interface MatrixClipboardOptions {
  editing: boolean;
  editable: boolean;
  grid: GridState;
  items: ServiceItem[];
  columns: MatrixColumn[];
  currency: Currency;
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
  cellOf: (pos: GridPos) => { cell: PriceCell | undefined; column: MatrixColumn } | null;
  onEdit?: (patches: PriceCellPatch[]) => void;
  onPasteBlock?: (rows: DiffRow[]) => void;
  startEdit: (pos: GridPos, typed?: string) => void;
}

/** Ctrl+C chép vùng dạng TSV · Ctrl+V dán: 1 ô → sửa ngay; ≥2 ô → DiffDialog (EXPERIENCE › Ma trận giá). */
export function useMatrixClipboard(p: MatrixClipboardOptions) {
  const {
    editing,
    editable,
    grid,
    items,
    columns,
    currency,
    cellAt,
    cellOf,
    onEdit,
    onPasteBlock,
    startEdit,
  } = p;

  const onCopy = useCallback(
    (e: ClipboardEvent<HTMLDivElement>) => {
      if (editing) return;
      const r = rangeOf(grid);
      const values: (number | null)[][] = [];
      for (let row = r.r0; row <= r.r1; row += 1) {
        const line: (number | null)[] = [];
        for (let col = r.c0; col <= r.c1; col += 1) {
          // Chép đúng giá của cột con đang chọn (GC hoặc Offer), không phải NET.
          const at = cellOf({ row, col });
          line.push(at ? columnValue(at.cell, at.column.field) : null);
        }
        values.push(line);
      }
      e.preventDefault();
      e.clipboardData.setData('text/plain', toTsv(values));
      toast.success(`Đã chép ${values.length * (values[0]?.length ?? 0)} ô`);
    },
    [editing, grid, cellOf],
  );

  const onPaste = useCallback(
    (e: ClipboardEvent<HTMLDivElement>) => {
      if (editing) return;
      e.preventDefault();
      if (!editable) return void toast.info('Bảng giá đang khoá — không dán được');
      const lines = parseClipboardGrid(e.clipboardData.getData('text/plain'));
      const r = rangeOf(grid);
      const start = { row: r.r0, col: r.c0 };
      const rows = pasteToDiff(lines, start, { items, columns, currency, cellAt });
      if (rows.length === 0) return;
      if (rows.length === 1 && lines.length === 1) {
        const [only] = rows;
        if (only.patch) onEdit?.([only.patch]);
        else startEdit(start, lines[0].find((v) => v.trim() !== '') ?? '');
        return;
      }
      onPasteBlock?.(rows);
    },
    [editing, editable, grid, items, columns, currency, cellAt, onEdit, onPasteBlock, startEdit],
  );

  return { onCopy, onPaste };
}
