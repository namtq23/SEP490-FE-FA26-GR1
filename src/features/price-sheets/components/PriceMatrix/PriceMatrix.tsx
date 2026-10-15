import { clsx } from 'clsx';
import { cn } from '@/lib/utils';
import type { Currency, Id, ServiceType } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { MatrixController } from '../../hooks/use-matrix-controller';
import type { PriceCell } from '../../services/price-sheet.types';
import type { CellFlags } from '../../utils/cell-flags';
import { ROW_HEADER_LABELS, unitLabel } from '../../utils/cell-display';
import { cellKey } from '../../utils/draft-overlay';
import { inRange, rangeSize } from '../../utils/grid-nav';
import { MatrixCell } from './MatrixCell';
import { MatrixRowHeader } from './MatrixRowHeader';

export interface PriceMatrixProps {
  /** Nhãn ARIA của lưới, vd "Ma trận giá Furama Resort Đà Nẵng — Thu–Đông 2026". */
  label: string;
  items: ServiceItem[];
  segments: MarketSegment[];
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
  /** Panel trả về đang mở: các ô đã gắn + bật/tắt. */
  returnMode?: { flagged: Set<string>; onToggle: (key: string) => void };
  className?: string;
}

/**
 * Ma trận giá (ARIA grid): hàng = mục dịch vụ, cột = phân khúc; tiêu đề hàng/cột cố định khi cuộn.
 * Dùng chung ở Trình nhập, Màn duyệt, ngăn xem bảng gốc của Kho giá. Cột tên hàng 160px, cột phân khúc
 * tối thiểu 128px (utils/matrix-size.ts); hẹp hơn thì lưới cuộn ngang.
 */
export function PriceMatrix(p: PriceMatrixProps) {
  const { ctrl, items, segments } = p;
  const multi = rangeSize(ctrl.range) > 1;
  return (
    <div
      ref={ctrl.gridRef}
      role="grid"
      aria-label={p.label}
      aria-rowcount={items.length + 1}
      aria-colcount={segments.length + 1}
      aria-readonly={p.locked}
      aria-multiselectable
      className={cn('relative min-h-0 overflow-auto border border-rule bg-sheet', p.className)}
      {...ctrl.gridHandlers}
    >
      <div role="row" className="sticky top-0 z-20 flex w-full min-w-fit">
        <div
          role="columnheader"
          className="sticky left-0 z-30 flex w-40 shrink-0 flex-col justify-end border-r border-b border-rule-strong bg-sheet-2 px-3 py-2"
        >
          <span className="text-label text-ink-3 uppercase">{ROW_HEADER_LABELS[p.serviceType]}</span>
          <span className="text-caption text-ink-3">{unitLabel(p.serviceType, p.currency)}</span>
        </div>
        {segments.map((seg, c) => (
          <div
            key={seg.id}
            role="columnheader"
            className={clsx(
              'flex min-w-32 flex-1 basis-0 items-end justify-end border-b border-rule-strong px-1.5 py-2 text-right text-label uppercase',
              c === ctrl.grid.active.col ? 'bg-sheet text-ink-2' : 'bg-sheet-2 text-ink-3',
            )}
          >
            {seg.name}
          </div>
        ))}
      </div>
      {items.map((item, row) => (
        <div role="row" key={item.id} className="flex w-full min-w-fit">
          <MatrixRowHeader item={item} active={row === ctrl.grid.active.row} />
          {segments.map((seg, col) => {
            const key = cellKey(item.id, seg.id);
            const pos = { row, col };
            const active = row === ctrl.grid.active.row && col === ctrl.grid.active.col;
            const editing =
              ctrl.editing && ctrl.editing.pos.row === row && ctrl.editing.pos.col === col
                ? ctrl.editing
                : null;
            return (
              <MatrixCell
                key={seg.id}
                pos={pos}
                item={item}
                segment={seg}
                cell={p.cellAt(item.id, seg.id)}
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
