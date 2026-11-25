import { formatNumber } from '@/lib/format';
import type { BackendQuotationItem } from '../../services/quotation-detail.api';
import { supplierChangeDiff } from '../../utils/comparison-supplier';

const signed = (value: number) => `${value > 0 ? '+' : ''}${formatNumber(value)}`;

/** E1-07 / #128: giá cũ, giá mới và chênh lệch trước khi xác nhận đổi NCC. */
export function SupplierChangeDiff({
  item,
  newUnitCost,
  currency,
}: {
  item: BackendQuotationItem;
  newUnitCost: number;
  currency: string;
}) {
  const d = supplierChangeDiff(item, newUnitCost);
  return (
    <div
      className="col-span-full rounded-md border border-rule p-3 text-sm"
      role="group"
      aria-label="Đối chiếu giá trước khi đổi NCC"
    >
      <p className="font-medium">Đối chiếu trước khi lưu ({currency})</p>
      <p>
        Giá vốn gốc / đơn vị: {formatNumber(d.oldUnitCost)} → {formatNumber(d.newUnitCost)} (
        {signed(d.unitDiff)})
      </p>
      <p>
        Thành tiền vốn ({d.costQuantity} × {d.occurrenceCount} lần): {formatNumber(d.oldLineCost)} →{' '}
        {formatNumber(d.newLineCost)} ({signed(d.lineDiff)})
      </p>
      <p className="text-caption text-ink-3">
        Giữ nguyên số lượng, FOC và số lần của dòng. Tổng báo giá cập nhật sau khi lưu.
      </p>
    </div>
  );
}
