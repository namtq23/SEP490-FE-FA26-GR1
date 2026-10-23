import { clsx } from 'clsx';
import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { formatAmount, formatSignedPercent } from '@/lib/format';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { CommitMove, EditingState } from '../../hooks/use-matrix-controller';
import type { PriceCell } from '../../services/price-sheet.types';
import type { CellFlags } from '../../utils/cell-flags';
import { columnAriaLabel, columnSummary, deviationText, itemAriaLabel } from '../../utils/cell-display';
import type { GridPos } from '../../utils/grid-nav';
import { columnValue, fieldTitle, type MatrixColumn } from '../../utils/matrix-columns';
import { CellEditor } from './CellEditor';

export interface MatrixCellProps {
  pos: GridPos;
  item: ServiceItem;
  /** Cột con của lưới: phân khúc + GC/Offer. */
  column: MatrixColumn;
  cell: PriceCell | undefined;
  /** Cột con này đang giữ giá NET của ô → chỗ vẽ cờ lệch và ô chọn khi trả về. */
  isNetColumn: boolean;
  flags?: CellFlags;
  previousSeasonName?: string;
  /** Tooltip/ARIA của ô lệch — 'short' (Trình nhập): "lệch +24% so với …" · 'full' (Màn duyệt): kèm giá cũ. */
  conflictDetail: 'short' | 'full';
  active: boolean;
  inRange: boolean;
  locked: boolean;
  editing: EditingState | null;
  /** Panel trả về đang mở: ô chọn ở góc. */
  returnMode?: { checked: boolean; onToggle: () => void };
  onMouseDown: (pos: GridPos, e: MouseEvent) => void;
  onMouseEnter: (pos: GridPos) => void;
  onDoubleClick: (pos: GridPos) => void;
  onEditChange: (text: string) => void;
  onEditCommit: (move: CommitMove) => void;
  onEditCancel: () => void;
}

/**
 * Ô ma trận giá gọn (DESIGN › matrix-cell, tối thiểu 56px): giá của đúng cột con (GC hoặc Offer) in đậm,
 * kèm cờ "▲ +37%" khi lệch, + tối đa 2 dòng phụ caption một hàng, cắt "…"; đầy đủ ở tooltip và nhãn ARIA.
 * Trạng thái qua data-* (matrix.css).
 */
export function MatrixCell(p: MatrixCellProps) {
  const { cell, column, flags, item } = p;
  const field = column.field;
  const segment = column.segment;
  const value = columnValue(cell, field);
  const isEditing = !!p.editing;
  // Cờ lệch / ô bị gắn là của cả ô → chỉ hiện ở cột giữ giá NET, khỏi đếm hai lần.
  const deviation = p.isNetColumn ? flags?.deviation : undefined;
  const offerAbove = p.isNetColumn ? flags?.offerAbove : undefined;
  const returnable = p.isNetColumn ? p.returnMode : undefined;
  const flagged = returnable ? returnable.checked : p.isNetColumn && !!flags?.flagged;
  const summary = columnSummary(cell, item, field, p.isNetColumn);
  const states = [
    deviation &&
      deviationText(deviation, cell?.currency ?? 'VND', p.previousSeasonName, p.conflictDetail === 'full'),
    flagged && 'đã gắn khi trả về',
  ].filter((s): s is string => !!s);
  const tooltip = [...states, ...summary.details].join('\n') || undefined;

  return (
    <div
      role="gridcell"
      data-row={p.pos.row}
      data-col={p.pos.col}
      tabIndex={p.active ? 0 : -1}
      aria-selected={p.active || p.inRange}
      aria-readonly={p.locked}
      aria-label={columnAriaLabel(item, segment.name, field, cell, [...states, ...summary.details])}
      title={isEditing ? undefined : tooltip}
      className={clsx(
        'matrix-cell -mt-px -ml-px min-w-24 flex-1 basis-0',
        (p.active || deviation || flagged) && 'z-1',
      )}
      data-group-start={column.groupStart ? '' : undefined}
      data-field={field}
      data-state={isEditing ? 'editing' : p.active ? 'selected' : undefined}
      data-in-range={p.inRange && !p.active ? '' : undefined}
      data-empty={value === null && !isEditing ? '' : undefined}
      data-conflict={deviation && !isEditing ? '' : undefined}
      data-invalid={p.editing?.error ? '' : undefined}
      data-flagged={flagged ? '' : undefined}
      data-locked={p.locked ? '' : undefined}
      data-return={returnable ? '' : undefined}
      onMouseDown={(e) => p.onMouseDown(p.pos, e)}
      onMouseEnter={() => p.onMouseEnter(p.pos)}
      onDoubleClick={() => p.onDoubleClick(p.pos)}
      onClick={() => returnable?.onToggle()}
    >
      {p.editing ? (
        <CellEditor
          editing={p.editing}
          label={`${fieldTitle(field)} ${itemAriaLabel(item)} × ${segment.name}`}
          onChange={p.onEditChange}
          onCommit={p.onEditCommit}
          onCancel={p.onEditCancel}
        />
      ) : value === null ? (
        <span className="flex min-h-11 items-center justify-center text-caption">—</span>
      ) : (
        <>
          <div className="matrix-cell__head">
            {deviation ? (
              <span className="matrix-cell__flag">
                <TriangleAlert aria-hidden strokeWidth={2} />
                <span className="matrix-cell__flag-pct">{formatSignedPercent(deviation.pct, 0)}</span>
              </span>
            ) : (
              offerAbove !== undefined && (
                <span className="matrix-cell__flag">
                  <CircleAlert aria-hidden strokeWidth={2} />
                </span>
              )
            )}
            <span className="matrix-cell__net">{formatAmount(value, cell!.currency)}</span>
          </div>
          {summary.lines.map((line) => (
            <div key={line.text} className="matrix-cell__sub" data-tone={line.tone}>
              {line.text}
            </div>
          ))}
        </>
      )}
      {returnable && (
        <Checkbox
          tabIndex={-1}
          aria-label="Gắn ô khi trả về"
          checked={returnable.checked}
          onClick={(e) => e.stopPropagation()}
          onCheckedChange={() => returnable.onToggle()}
          className="absolute top-1 right-1 size-3.5"
        />
      )}
    </div>
  );
}
