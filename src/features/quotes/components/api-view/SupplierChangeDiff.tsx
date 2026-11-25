import { formatNumber } from '@/lib/format';
import type { BackendQuotationItem } from '../../services/quotation-detail.api';
import { supplierChangeDiff, type CostBasis } from '../../utils/comparison-supplier';

const money = (value: number) => formatNumber(value, 2);
const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`;
// Ô số lượng / số lần nhận số lẻ bất kỳ (step="any") → hiện đúng số đã nhập, không làm tròn,
// để hệ số hiển thị luôn khớp số dùng tính thành tiền.
const count = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 20 });

function AutoFocNote() {
  return (
    <p className="text-caption text-ink-3">
      FOC đang tính tự động: FOC theo ô giá hoặc quy tắc của NCC mới có thể đổi số lượng tính vốn khi lưu, nên
      thành tiền vốn là ước tính.
    </p>
  );
}

/** E1-07 / #128: giá cũ, giá mới và chênh lệch trước khi xác nhận đổi NCC. */
export function SupplierChangeDiff({
  item,
  newUnitCost,
  currency,
  basis,
  awaitingPrice = false,
  autoFoc = false,
}: {
  item: BackendQuotationItem;
  newUnitCost: number;
  currency: string;
  /** SL tính vốn và số lần đang nhập (chưa lưu); bỏ trống = theo dòng đã lưu. */
  basis?: CostBasis;
  /** Dòng cũ đang chờ giá: giá 0 lưu tạm không phải giá thật → không so chênh lệch. */
  awaitingPrice?: boolean;
  /** FOC tự động: FOC theo ô giá / quy tắc mới có thể đổi SL tính vốn khi lưu. */
  autoFoc?: boolean;
}) {
  const d = supplierChangeDiff(item, newUnitCost, basis);
  const factor = `${count(d.costQuantity)} × ${count(d.occurrenceCount)} lần`;
  if (awaitingPrice)
    return (
      <div
        className="col-span-full rounded-md border border-rule p-3 text-sm"
        role="group"
        aria-label="Đối chiếu giá trước khi đổi NCC"
      >
        <p className="font-medium">Đối chiếu trước khi lưu ({currency})</p>
        <p>Giá vốn gốc / đơn vị: chưa có giá → {money(d.newUnitCost)}</p>
        <p>
          Thành tiền vốn ({factor}): chưa cộng vào tổng → {autoFoc ? 'khoảng ' : ''}
          {money(d.newLineCost)}
        </p>
        {autoFoc && <AutoFocNote />}
        <p className="text-caption text-ink-3">
          Dòng đang chờ giá chưa được cộng vào tổng; sau khi lưu giá mới, dòng được tính vào tổng báo giá.
        </p>
      </div>
    );
  return (
    <div
      className="col-span-full rounded-md border border-rule p-3 text-sm"
      role="group"
      aria-label="Đối chiếu giá trước khi đổi NCC"
    >
      <p className="font-medium">Đối chiếu trước khi lưu ({currency})</p>
      <p>
        {d.oldIncludesRules ? 'Giá vốn / đơn vị (cũ sau quy tắc → mới gốc)' : 'Giá vốn gốc / đơn vị'}:{' '}
        {money(d.oldUnitCost)} → {money(d.newUnitCost)} ({signed(d.unitDiff)})
      </p>
      <p>
        Thành tiền vốn ({factor}): {money(d.oldLineCost)} → {autoFoc ? 'khoảng ' : ''}
        {money(d.newLineCost)} ({signed(d.lineDiff)})
      </p>
      {autoFoc && <AutoFocNote />}
      {d.oldIncludesRules && (
        <p className="text-caption text-ink-3">
          Dòng cũ không lưu giá gốc nên giá cũ đã gồm quy tắc giá; giá mới chưa gồm quy tắc. Chênh lệch chỉ để
          tham khảo.
        </p>
      )}
      <p className="text-caption text-ink-3">
        Tính theo số lượng tính vốn và số lần đang nhập. Tổng báo giá cập nhật sau khi lưu.
      </p>
    </div>
  );
}
