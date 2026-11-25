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
      FOC đang tính tự động: FOC theo ô giá hoặc quy tắc mới có thể đổi số lượng tính vốn khi lưu, nên thành
      tiền vốn là ước tính.
    </p>
  );
}

/** Giá bán sau khi đổi: số nhập tay (MANUAL) hoặc null = BE tính lại theo quy tắc + markup khi lưu. */
export interface SaleChange {
  newUnitPrice: number | null;
  saleQuantity: number;
}

function SaleLines({ item, sale, occurrences }: { item: BackendQuotationItem; sale: SaleChange; occurrences: number }) {
  if (sale.newUnitPrice === null)
    return (
      <p className="text-caption text-ink-3">
        Giá bán đang theo quy tắc giá: máy chủ tính lại giá bán từ giá vốn mới và markup khi lưu.
      </p>
    );
  const factor = sale.saleQuantity * occurrences;
  const oldLine = Math.round(item.unitPrice * factor * 100) / 100;
  const newLine = Math.round(sale.newUnitPrice * factor * 100) / 100;
  return (
    <>
      <p>
        Giá bán / đơn vị (nhập tay): {money(item.unitPrice)} → {money(sale.newUnitPrice)} (
        {signed(Math.round((sale.newUnitPrice - item.unitPrice) * 100) / 100)})
      </p>
      <p>
        Thành tiền bán ({count(sale.saleQuantity)} × {count(occurrences)} lần): {money(oldLine)} →{' '}
        {money(newLine)} ({signed(Math.round((newLine - oldLine) * 100) / 100)})
      </p>
    </>
  );
}

/** E1-07 / #128: giá cũ, giá mới và chênh lệch trước khi lưu (đổi NCC, đổi ô giá hoặc sửa tay giá vốn). */
export function SupplierChangeDiff({
  item,
  newUnitCost,
  currency,
  basis,
  awaitingPrice = false,
  autoFoc = false,
  sale,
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
  /** Có thì hiện thêm giá bán / thành tiền bán. */
  sale?: SaleChange;
}) {
  const d = supplierChangeDiff(item, newUnitCost, basis);
  const factor = `${count(d.costQuantity)} × ${count(d.occurrenceCount)} lần`;
  if (awaitingPrice)
    return (
      <div
        className="col-span-full rounded-md border border-rule p-3 text-sm"
        role="group"
        aria-label="Đối chiếu giá trước khi lưu"
      >
        <p className="font-medium">Đối chiếu trước khi lưu ({currency})</p>
        <p>Giá vốn gốc / đơn vị: chưa có giá → {money(d.newUnitCost)}</p>
        <p>
          Thành tiền vốn ({factor}): chưa cộng vào tổng → {autoFoc ? 'khoảng ' : ''}
          {money(d.newLineCost)}
        </p>
        {autoFoc && <AutoFocNote />}
        {sale && sale.newUnitPrice === null && (
          <SaleLines item={item} sale={sale} occurrences={d.occurrenceCount} />
        )}
        <p className="text-caption text-ink-3">
          Dòng đang chờ giá chưa được cộng vào tổng; sau khi lưu giá mới, dòng được tính vào tổng báo giá.
        </p>
      </div>
    );
  return (
    <div
      className="col-span-full rounded-md border border-rule p-3 text-sm"
      role="group"
      aria-label="Đối chiếu giá trước khi lưu"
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
      {sale && <SaleLines item={item} sale={sale} occurrences={d.occurrenceCount} />}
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
