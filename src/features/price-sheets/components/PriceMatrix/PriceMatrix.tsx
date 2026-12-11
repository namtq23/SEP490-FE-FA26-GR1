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
import { columnKey, fieldLabel, fieldTitle, netFieldOf, type MatrixColumn } from '../../utils/matrix-columns';
import { MatrixCell } from './MatrixCell';
import { MatrixRowHeader } from './MatrixRowHeader';

/** Bỏ (ẩn) cột/hàng cho đỡ rối — chỉ đổi cách xem, giá đã nhập vẫn còn. */
export interface MatrixHideHandlers {
  /** Bỏ trống với bảng giá không chia phân khúc (nhà hàng): chỉ còn một cột nên không bỏ được. */
  onHideColumn?: (col: MatrixColumn) => void;
  onHideSegment?: (segmentId: Id) => void;
  onHideRow: (itemId: Id) => void;
}

export interface MatrixRowDeactivateHandler {
  /** Ngừng dịch vụ ngay tại Trình nhập (quyền `suppliers.edit`) — khỏi phải sang hồ sơ NCC. */
  onDeactivateRow: (item: ServiceItem) => void;
}

/** Bảng giá xe: loại xe của từng tuyến (hiện ở đầu hàng; có `onChange` thì chọn được). */
export interface MatrixVehicleTypes {
  types: { id: number; name: string; seatCapacity: number }[];
  typeOf: (itemId: Id) => number | null;
  onChange?: (itemId: Id, vehicleTypeId: number | null) => void;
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
  /** Có thì hiện nút ngừng dịch vụ ở nhãn hàng; bỏ trống (không có quyền NCC) thì không hiện. */
  deactivate?: MatrixRowDeactivateHandler;
  /** Panel trả về đang mở: các ô đã gắn + bật/tắt. */
  returnMode?: { flagged: Set<string>; onToggle: (key: string) => void };
  vehicleTypes?: MatrixVehicleTypes;
  className?: string;
}

/*
 * Nút bỏ cột nằm ngoài luồng (absolute): để trong luồng thì dù `opacity-0` nó vẫn chiếm ~20px,
 * đẩy nhãn cột lệch khỏi cột số bên dưới.
 */
const HIDE_BTN =
  'absolute top-1/2 left-1 inline-flex size-4 -translate-y-1/2 items-center justify-center rounded-sm bg-inherit text-ink-3 opacity-0 transition hover:bg-sheet-3 hover:text-ink focus-visible:opacity-100 group-hover/col:opacity-100';

/**
 * Ma trận giá (ARIA grid): hàng = mục dịch vụ, cột = phân khúc tách sẵn hai cột con **GC | Offer**
 * (gõ trực tiếp vào từng cột, không phải chuyển "cột giá đang nhập"). Tiêu đề hàng/cột cố định khi cuộn;
 * nút bỏ ở tiêu đề để bớt cột con / cả phân khúc / hàng. Dùng chung ở Trình nhập, Màn duyệt, ngăn xem
 * bảng gốc của Kho giá. Cột tên hàng 192px, cột con tối thiểu 144px (utils/matrix-size.ts).
 */
export function PriceMatrix(p: PriceMatrixProps) {
  const { ctrl, items, columns } = p;
  const multi = rangeSize(ctrl.range) > 1;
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
      {/* Tiêu đề cấp 1: tên phân khúc, đặt ở cột con cuối của phân khúc. */}
      <div role="row" className="sticky top-0 z-20 flex h-12 w-full min-w-fit">
        <div
          role="columnheader"
          className="sticky left-0 z-30 flex w-48 shrink-0 flex-col justify-center border-r border-rule-strong bg-sheet-2 px-3"
        >
          <span className="text-label text-ink-3">{ROW_HEADER_LABELS[p.serviceType]}</span>
          <span className="text-caption text-ink-3">{unitLabel(p.serviceType, p.currency)}</span>
        </div>
        {columns.map((col) => {
          // Một ô tiêu đề cho **mỗi** cột con, cùng lớp và cùng lề âm như ô dữ liệu bên dưới:
          // ô gộp `grow-2` trước đây lệch dần 1px mỗi phân khúc vì nuốt lề âm của hai cột con.
          const span = col.groupStart ? columns.filter((o) => o.segment.id === col.segment.id).length : 0;
          return (
            <div
              key={columnKey(col.segment.id, col.field)}
              role="columnheader"
              aria-label={span ? col.segment.name : undefined}
              title={col.segment.name}
              className={clsx(
                // Cùng box model với ô dữ liệu (viền 1px hai bên + đệm 6px) thì chữ mới thẳng cột
                // với con số bên dưới; viền trong nhóm để trong suốt nên nhóm vẫn đọc như một khối.
                'group/col relative -ml-px flex min-w-36 flex-1 basis-0 items-center justify-end border-x border-transparent px-2 text-right text-label',
                col.groupStart && 'border-l-rule-strong',
                col.segment.id === activeSegmentId ? 'bg-sheet text-ink-2' : 'bg-sheet-2 text-ink-3',
              )}
            >
              {/*
               * Nhãn phân khúc trải (absolute) trên đúng các cột con của nó và căn giữa: để trong luồng
               * thì nó căn phải trong **một** cột con, nhìn như nhãn trượt hẳn sang cột Offer.
               */}
              {span > 0 && (
                <span
                  title={col.segment.name}
                  className={clsx(
                    'pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center justify-center px-6 text-center leading-snug',
                    span === 2 ? 'w-[200%]' : 'w-full',
                  )}
                >
                  <span className="line-clamp-2 break-words">{col.segment.name}</span>
                </span>
              )}
              {p.hide?.onHideSegment && col.groupStart && (
                <button
                  type="button"
                  tabIndex={-1}
                  title={`Bỏ phân khúc ${col.segment.name}`}
                  aria-label={`Bỏ phân khúc ${col.segment.name}`}
                  onClick={() => p.hide?.onHideSegment?.(col.segment.id)}
                  className={HIDE_BTN}
                >
                  <X aria-hidden strokeWidth={2} className="size-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {/* Tiêu đề cấp 2: cột con GC | Offer. */}
      <div role="row" className="sticky top-12 z-20 flex min-h-7 w-full min-w-fit">
        <div
          role="columnheader"
          className="sticky left-0 z-30 w-48 shrink-0 border-r border-b border-rule-strong bg-sheet-2"
        />
        {columns.map((col, c) => (
          <div
            key={columnKey(col.segment.id, col.field)}
            role="columnheader"
            title={`${fieldTitle(col.field)} · ${col.segment.name}`}
            className={clsx(
              // Viền hai bên như ô dữ liệu: vừa khớp đệm, vừa nối liền đường kẻ GC|OFFER từ tiêu đề xuống lưới.
              'group/col relative -ml-px flex min-w-36 flex-1 basis-0 items-center justify-end border-x border-b border-rule border-b-rule-strong px-2 pb-1 text-right text-label uppercase',
              col.groupStart && 'border-l-rule-strong',
              c === ctrl.grid.active.col ? 'bg-sheet text-ink-2' : 'bg-sheet-2 text-ink-3',
            )}
          >
            <span className="truncate">{fieldLabel(col.field)}</span>
            {p.hide?.onHideColumn && (
              <button
                type="button"
                tabIndex={-1}
                title={`Bỏ cột ${fieldTitle(col.field)} của ${col.segment.name}`}
                aria-label={`Bỏ cột ${fieldTitle(col.field)} của ${col.segment.name}`}
                onClick={() => p.hide?.onHideColumn?.(col)}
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
            onDeactivate={p.deactivate ? () => p.deactivate?.onDeactivateRow(item) : undefined}
            vehicle={
              p.vehicleTypes && item.type === 'vehicle'
                ? {
                    types: p.vehicleTypes.types,
                    value: p.vehicleTypes.typeOf(item.id),
                    onChange: p.locked
                      ? undefined
                      : p.vehicleTypes.onChange && ((id) => p.vehicleTypes?.onChange?.(item.id, id)),
                  }
                : undefined
            }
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
