import { clsx } from 'clsx';
import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { formatAmount, formatSignedPercent } from '@/lib/format';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { CommitMove, EditingState } from '../../hooks/use-matrix-controller';
import type { PriceCell } from '../../services/price-sheet.types';
import type { CellFlags } from '../../utils/cell-flags';
import { netPrice } from '../../utils/cell-price';
import { cellAriaLabel, cellSummary, deviationText, itemAriaLabel } from '../../utils/cell-display';
import type { GridPos } from '../../utils/grid-nav';
import { CellEditor } from './CellEditor';

export interface MatrixCellProps {
  pos: GridPos;
  item: ServiceItem;
  segment: MarketSegment;
  cell: PriceCell | undefined;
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
 * Ô ma trận giá gọn (DESIGN › matrix-cell, tối thiểu 56px): hàng NET (đậm, kèm cờ "▲ +37%" khi lệch) + tối đa
 * 2 dòng phụ caption một hàng, cắt "…"; đầy đủ ở tooltip và nhãn ARIA. Trạng thái qua data-* (matrix.css).
 */
export function MatrixCell(p: MatrixCellProps) {
  const { cell, flags, item, segment } = p;
  const net = netPrice(cell);
  const isEditing = !!p.editing;
  const deviation = flags?.deviation;
  const flagged = p.returnMode ? p.returnMode.checked : !!flags?.flagged;
  const summary = cellSummary(cell, item);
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
      aria-label={cellAriaLabel(item, segment.name, cell, [...states, ...summary.details])}
      title={isEditing ? undefined : tooltip}
      className={clsx(
        'matrix-cell -mt-px -ml-px min-w-32 flex-1 basis-0',
        (p.active || deviation || flagged) && 'z-1',
      )}
      data-state={isEditing ? 'editing' : p.active ? 'selected' : undefined}
      data-in-range={p.inRange && !p.active ? '' : undefined}
      data-empty={net === null && !isEditing ? '' : undefined}
      data-conflict={deviation && !isEditing ? '' : undefined}
      data-invalid={p.editing?.error ? '' : undefined}
      data-flagged={flagged ? '' : undefined}
      data-locked={p.locked ? '' : undefined}
      data-return={p.returnMode ? '' : undefined}
      onMouseDown={(e) => p.onMouseDown(p.pos, e)}
      onMouseEnter={() => p.onMouseEnter(p.pos)}
      onDoubleClick={() => p.onDoubleClick(p.pos)}
      onClick={() => p.returnMode?.onToggle()}
    >
      {p.editing ? (
        <CellEditor
          editing={p.editing}
          label={`${itemAriaLabel(item)} × ${segment.name}`}
          onChange={p.onEditChange}
          onCommit={p.onEditCommit}
          onCancel={p.onEditCancel}
        />
      ) : net === null ? (
        <span className="flex min-h-11 items-center justify-center text-caption">Chưa có giá</span>
      ) : (
        <>
          <div className="matrix-cell__head">
            {deviation ? (
              <span className="matrix-cell__flag">
                <TriangleAlert aria-hidden strokeWidth={2} />
                <span className="matrix-cell__flag-pct">{formatSignedPercent(deviation.pct, 0)}</span>
              </span>
            ) : (
              flags?.offerAbove !== undefined && (
                <span className="matrix-cell__flag">
                  <CircleAlert aria-hidden strokeWidth={2} />
                </span>
              )
            )}
            <span className="matrix-cell__net">{formatAmount(net, cell!.currency)}</span>
          </div>
          {summary.lines.map((line) => (
            <div key={line.text} className="matrix-cell__sub" data-tone={line.tone}>
              {line.text}
            </div>
          ))}
        </>
      )}
      {p.returnMode && (
        <Checkbox
          tabIndex={-1}
          aria-label="Gắn ô khi trả về"
          checked={p.returnMode.checked}
          onClick={(e) => e.stopPropagation()}
          onCheckedChange={() => p.returnMode?.onToggle()}
          className="absolute top-1 right-1 size-3.5"
        />
      )}
    </div>
  );
}
