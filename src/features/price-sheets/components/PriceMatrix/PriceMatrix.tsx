import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Currency, Id, ServiceType } from '@/types/common';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { MatrixController } from '../../hooks/use-matrix-controller';
import type { PriceCell } from '../../services/price-sheet.types';
import type { CellFlags } from '../../utils/cell-flags';
import { ROW_HEADER_LABELS, unitLabel } from '../../utils/cell-display';
import { cellKey } from '../../utils/draft-overlay';
import { inRange, rangeSize } from '../../utils/grid-nav';
import {
  columnGroups,
  columnKey,
  fieldLabel,
  fieldTitle,
  netFieldOf,
  type MatrixColumn,
} from '../../utils/matrix-columns';
import { MatrixCell } from './MatrixCell';
import { MatrixRowHeader } from './MatrixRowHeader';

/** Bỏ (ẩn) cột/hàng cho đỡ rối — chỉ đổi cách xem, giá đã nhập vẫn còn. */
export interface MatrixHideHandlers {
  onHideColumn: (col: MatrixColumn) => void;
  onHideSegment: (segmentId: Id) => void;
  onHideRow: (itemId: Id) => void;
}

export interface PriceMatrixProps {
  /** Nhãn ARIA của lưới, vd "Ma trận giá Furama Resort Đà Nẵng — Thu–Đông 2026". */
  label: string;
  items: ServiceItem[];
  /** Cột con của lưới: phân khúc × {GC, Offer}, đã bỏ cột đang ẩn (utils/matrix-columns.ts). */
  columns: MatrixColumn[];
  serviceType: ServiceType;
  currency: Currency;
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
  flags: Map<string, CellFlags>;
  previousSeasonName?: string;
  /** Dòng phụ ô lệch: 'short' ở Trình nhập, 'full' ở Màn duyệt / xem bảng gốc. */
  conflictDetail?: 'short' | 'full';
  ctrl: MatrixController;
  /** Chỉ đọc (Chờ duyệt / Đã duyệt / Hết hiệu lực / ngoài quyền). */
  locked: boolean;
  /** Có thì hiện nút bỏ cột/phân khúc/hàng; bỏ trống (màn chỉ xem) thì không hiện. */
  hide?: MatrixHideHandlers;
  /** Panel trả về đang mở: các ô đã gắn + bật/tắt. */
  returnMode?: { flagged: Set<string>; onToggle: (key: string) => void };
  className?: string;
}

const HIDE_BTN =
  'inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-ink-3 opacity-0 transition hover:bg-sheet-3 hover:text-ink focus-visible:opacity-100 group-hover/col:opacity-100';

/**
 * Ma trận giá (ARIA grid): hàng = mục dịch vụ, cột = phân khúc tách sẵn hai cột con **GC | Offer**
 * (gõ trực tiếp vào từng cột, không phải chuyển "cột giá đang nhập"). Tiêu đề hàng/cột cố định khi cuộn;
 * nút bỏ ở tiêu đề để bớt cột con / cả phân khúc / hàng. Dùng chung ở Trình nhập, Màn duyệt, ngăn xem
 * bảng gốc của Kho giá. Cột tên hàng 160px, cột con tối thiểu 96px (utils/matrix-size.ts).
 */
export function PriceMatrix(p: PriceMatrixProps) {
  const { ctrl, items, columns } = p;
  const multi = rangeSize(ctrl.range) > 1;
  const groups = columnGroups(columns);
  const activeSegmentId = columns[ctrl.grid.active.col]?.segment.id;
  return (
    <div
      ref={ctrl.gridRef}
      role="grid"
      aria-label={p.label}
      aria-rowcount={items.length + 2}
      aria-colcount={columns.length + 1}
      aria-readonly={p.locked}
      aria-multiselectable
      className={cn('relative min-h-0 overflow-auto border border-rule bg-sheet', p.className)}
      {...ctrl.gridHandlers}
    >
      {/* Tiêu đề cấp 1: tên phân khúc trải trên các cột con còn hiện. */}
      <div role="row" className="sticky top-0 z-20 flex w-full min-w-fit">
        <div
          role="columnheader"
          className="sticky left-0 z-30 flex w-40 shrink-0 flex-col justify-end border-r border-rule-strong bg-sheet-2 px-3 pt-2"
        >
          <span className="text-label text-ink-3 uppercase">{ROW_HEADER_LABELS[p.serviceType]}</span>
          <span className="text-caption text-ink-3">{unitLabel(p.serviceType, p.currency)}</span>
        </div>
        {groups.map((group) => (
          <div
            key={group.segment.id}
            role="columnheader"
            className={clsx(
              'group/col flex basis-0 items-center justify-end gap-1 border-l border-rule-strong px-1.5 pt-2 text-right text-label uppercase',
              // Trải trên đúng số cột con còn hiện của phân khúc (tối đa hai: GC và Offer).
              group.span === 2 ? 'min-w-48 grow-2' : 'min-w-24 grow',
              group.segment.id === activeSegmentId ? 'bg-sheet text-ink-2' : 'bg-sheet-2 text-ink-3',
            )}
          >
            <span className="truncate">{group.segment.name}</span>
            {p.hide && (
              <button
                type="button"
                tabIndex={-1}
                title={`Bỏ phân khúc ${group.segment.name}`}
                aria-label={`Bỏ phân khúc ${group.segment.name}`}
                onClick={() => p.hide?.onHideSegment(group.segment.id)}
                className={HIDE_BTN}
              >
                <X aria-hidden strokeWidth={2} className="size-3" />
              </button>
            )}
          </div>
        ))}
      </div>
      {/* Tiêu đề cấp 2: cột con GC | Offer. */}
      <div role="row" className="sticky top-[2.125rem] z-20 flex w-full min-w-fit">
        <div
          role="columnheader"
          className="sticky left-0 z-30 w-40 shrink-0 border-r border-b border-rule-strong bg-sheet-2"
        />
        {columns.map((col, c) => (
          <div
            key={columnKey(col.segment.id, col.field)}
            role="columnheader"
            title={`${fieldTitle(col.field)} · ${col.segment.name}`}
            className={clsx(
              'group/col flex min-w-24 flex-1 basis-0 items-center justify-end gap-1 border-b border-rule-strong px-1.5 pb-1 text-right text-label uppercase',
              col.groupStart && 'border-l border-rule-strong',
              c === ctrl.grid.active.col ? 'bg-sheet text-ink-2' : 'bg-sheet-2 text-ink-3',
            )}
          >
            <span className="truncate">{fieldLabel(col.field)}</span>
            {p.hide && (
              <button
                type="button"
                tabIndex={-1}
                title={`Bỏ cột ${fieldTitle(col.field)} của ${col.segment.name}`}
                aria-label={`Bỏ cột ${fieldTitle(col.field)} của ${col.segment.name}`}
                onClick={() => p.hide?.onHideColumn(col)}
                className={HIDE_BTN}
              >
                <X aria-hidden strokeWidth={2} className="size-3" />
              </button>
            )}
          </div>
        ))}
      </div>
      {items.map((item, row) => (
        <div role="row" key={item.id} className="flex w-full min-w-fit">
          <MatrixRowHeader
            item={item}
            active={row === ctrl.grid.active.row}
            onHide={p.hide ? () => p.hide?.onHideRow(item.id) : undefined}
          />
          {columns.map((col, c) => {
            const seg = col.segment;
            const key = cellKey(item.id, seg.id);
            const pos = { row, col: c };
            const cell = p.cellAt(item.id, seg.id);
            const active = row === ctrl.grid.active.row && c === ctrl.grid.active.col;
            const editing =
              ctrl.editing && ctrl.editing.pos.row === row && ctrl.editing.pos.col === c
                ? ctrl.editing
                : null;
            return (
              <MatrixCell
                key={columnKey(seg.id, col.field)}
                pos={pos}
                item={item}
                column={col}
                isNetColumn={netFieldOf(cell) === col.field}
                cell={cell}
                flags={p.flags.get(key)}
                previousSeasonName={p.previousSeasonName}
                conflictDetail={p.conflictDetail ?? 'full'}
                active={active}
                inRange={multi && inRange(ctrl.range, pos)}
                locked={p.locked}
                editing={editing}
                returnMode={
                  p.returnMode
                    ? { checked: p.returnMode.flagged.has(key), onToggle: () => p.returnMode?.onToggle(key) }
                    : undefined
                }
                onMouseDown={ctrl.cellMouseDown}
                onMouseEnter={ctrl.cellMouseEnter}
                onDoubleClick={(at) => ctrl.startEdit(at)}
                onEditChange={ctrl.setEditText}
                onEditCommit={ctrl.commitEdit}
                onEditCancel={ctrl.cancelEdit}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
