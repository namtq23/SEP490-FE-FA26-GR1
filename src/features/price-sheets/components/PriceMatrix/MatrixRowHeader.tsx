import { clsx } from 'clsx';
import { CircleOff, X } from 'lucide-react';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import { itemDetail, menuItemsTooltip } from '../../utils/cell-display';
import { VehicleTypeField } from './VehicleTypeField';

/**
 * Nhãn hàng (cột cố định): tên mục dịch vụ + chi tiết theo loại (EXPERIENCE › biến thể ma trận).
 * Có `onHide` thì hiện nút bỏ hàng khỏi khung nhìn — giá đã nhập vẫn còn. Có `onDeactivate` thì
 * hiện nút ngừng dịch vụ ngay tại đây — khỏi phải sang hồ sơ NCC.
 */
export function MatrixRowHeader({
  item,
  active,
  onHide,
  onDeactivate,
  vehicle,
}: {
  item: ServiceItem;
  active: boolean;
  onHide?: () => void;
  onDeactivate?: () => void;
  /** Tuyến xe: loại xe của giá; có `onChange` thì chọn được ngay tại đây. */
  vehicle?: {
    types: { id: number; name: string; seatCapacity: number }[];
    value: number | null;
    onChange?: (vehicleTypeId: number | null) => void;
  };
}) {
  return (
    <div
      role="rowheader"
      className={clsx(
        'group/row sticky left-0 z-10 -mt-px flex w-48 shrink-0 items-center gap-1 border border-rule px-3 py-2',
        active ? 'bg-sheet-2' : 'bg-sheet',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="text-table font-medium text-ink">{item.name}</span>
          {item.type === 'hotel' && item.isRoh && (
            <span className="rounded-sm border border-rule-strong px-1 font-mono text-mono text-ink-2">
              ROH
            </span>
          )}
          {!item.active && (
            <span className="rounded-sm border border-rule-strong px-1 text-mono text-ink-3">
              Ngừng dịch vụ
            </span>
          )}
        </div>
        {/* Suất ăn: tooltip liệt kê món để người nhập giá/pax xem được mà không rời ma trận. */}
        <span
          className="text-caption text-ink-3"
          title={[itemDetail(item), menuItemsTooltip(item)].filter(Boolean).join('\n')}
        >
          {itemDetail(item)}
        </span>
        {vehicle && <VehicleTypeField item={item} {...vehicle} />}
      </div>
      {onDeactivate && item.active && (
        <button
          type="button"
          tabIndex={-1}
          title={`Ngừng dịch vụ ${item.name}`}
          aria-label={`Ngừng dịch vụ ${item.name}`}
          onClick={onDeactivate}
          className="hover:bg-sheet-3 inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-ink-3 opacity-0 transition group-hover/row:opacity-100 hover:text-ink focus-visible:opacity-100"
        >
          <CircleOff aria-hidden strokeWidth={2} className="size-3" />
        </button>
      )}
      {onHide && (
        <button
          type="button"
          tabIndex={-1}
          title={`Bỏ hàng ${item.name}`}
          aria-label={`Bỏ hàng ${item.name}`}
          onClick={onHide}
          className="hover:bg-sheet-3 inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-ink-3 opacity-0 transition group-hover/row:opacity-100 hover:text-ink focus-visible:opacity-100"
        >
          <X aria-hidden strokeWidth={2} className="size-3" />
        </button>
      )}
    </div>
  );
}
