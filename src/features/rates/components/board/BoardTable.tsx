import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Id } from '@/types/common';
import { buildBoardRows, type BoardColumn, type CompareItem } from '../../utils/compare-board';
import { BoardCellView } from './BoardCell';

interface BoardTableProps {
  columns: BoardColumn[];
  exchangeRate: number;
  segmentName: string;
  onRemove: (serviceItemId: Id) => void;
  onPeek: (item: CompareItem) => void;
  /** Có quyền thêm vào báo giá (Sale) → nút ở chân mỗi cột. */
  onAdd?: (item: CompareItem) => void;
}

/** So theo dòng (cùng loại): cột = mục (≤4), dòng = thuộc tính; ô tốt nhất mỗi dòng đậm + dấu tích. */
export function BoardTable({ columns, exchangeRate, segmentName, onRemove, onPeek, onAdd }: BoardTableProps) {
  const rows = buildBoardRows(columns, exchangeRate);
  // Một dòng tiêu đề mỗi cột: tên NCC; hai cột cùng NCC thì dùng tên dịch vụ để còn phân biệt.
  const supplierCount = new Map<string, number>();
  columns.forEach(({ item }) =>
    supplierCount.set(item.supplierName, (supplierCount.get(item.supplierName) ?? 0) + 1),
  );
  const headingOf = (item: CompareItem) =>
    (supplierCount.get(item.supplierName) ?? 0) > 1 ? item.serviceName : item.supplierName;
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <table className="data-table w-full table-fixed border-collapse">
        <caption className="sr-only">So sánh theo dòng, phân khúc {segmentName}</caption>
        <colgroup>
          <col className="w-44" />
          {columns.map((c) => (
            <col key={c.item.serviceItemId} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="px-3 text-left">
              Thuộc tính
            </th>
            {columns.map(({ item }) => (
              <th key={item.serviceItemId} scope="col" className="px-3 py-1.5 text-right normal-case">
                <span className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onPeek(item)}
                    className="min-w-0 truncate text-table font-semibold tracking-normal text-ink hover:text-primary-ink hover:underline"
                    title={`Xem nhanh ${item.supplierName} · ${item.serviceName}`}
                  >
                    {headingOf(item)}
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Bỏ ${item.supplierName} · ${item.serviceName} khỏi so sánh`}
                    onClick={() => onRemove(item.serviceItemId)}
                  >
                    <X />
                  </Button>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th
                scope="row"
                className="px-3 text-left text-table font-normal tracking-normal whitespace-normal text-ink-2 normal-case"
              >
                {r.key === 'net' ? 'NET' : r.label}
              </th>
              {r.cells.map((c, i) => (
                <td key={i} className="px-3 py-1 text-right">
                  <BoardCellView cell={c} best={r.best.includes(i)} />
                </td>
              ))}
            </tr>
          ))}
          {onAdd && (
            <tr>
              <td />
              {columns.map(({ item }) => (
                <td key={item.serviceItemId} className="px-3 py-2 text-right">
                  <Button variant="outline" size="sm" onClick={() => onAdd(item)}>
                    <Plus aria-hidden />
                    Thêm vào báo giá…
                  </Button>
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
