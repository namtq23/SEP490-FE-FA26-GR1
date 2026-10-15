import { clsx } from 'clsx';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import { itemDetail } from '../../utils/cell-display';

/** Nhãn hàng (cột cố định): tên mục dịch vụ + chi tiết theo loại (EXPERIENCE › biến thể ma trận). */
export function MatrixRowHeader({ item, active }: { item: ServiceItem; active: boolean }) {
  return (
    <div
      role="rowheader"
      className={clsx(
        'sticky left-0 z-10 -mt-px flex w-40 shrink-0 flex-col justify-center gap-0.5 border border-rule px-3 py-2',
        active ? 'bg-sheet-2' : 'bg-sheet',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="text-table font-medium text-ink">{item.name}</span>
        {item.type === 'hotel' && item.isRoh && (
          <span className="rounded-sm border border-rule-strong px-1 font-mono text-mono text-ink-2">
            ROH
          </span>
        )}
      </div>
      <span className="text-caption text-ink-3">{itemDetail(item)}</span>
    </div>
  );
}
