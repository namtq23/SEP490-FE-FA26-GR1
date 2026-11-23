import { formatNumber } from '@/lib/format';
import type { CostEstimateDetail, CostEstimateLine } from '../services/cost-estimate.api';

export const NO_SUPPLIER = 'Chưa gắn NCC';

/** Tiền theo mã tiền tệ của dự toán: VND không lẻ, còn lại 2 số lẻ. */
export function money(value: number, currency: string): string {
  return `${formatNumber(value, currency === 'VND' ? 0 : 2)} ${currency}`;
}

export interface SupplierGroup {
  key: string;
  supplierName: string;
  lines: CostEstimateLine[];
  subtotal: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Gom dòng dự toán theo NCC, giữ thứ tự xuất hiện (theo ngày); dòng không có NCC gom cuối. */
export function groupBySupplier(lines: CostEstimateLine[]): SupplierGroup[] {
  const groups = new Map<string, SupplierGroup>();
  for (const line of lines) {
    const key = line.supplierId === null ? 'none' : String(line.supplierId);
    const group = groups.get(key) ?? {
      key,
      supplierName: line.supplierName ?? NO_SUPPLIER,
      lines: [],
      subtotal: 0,
    };
    group.lines.push(line);
    group.subtotal = round2(group.subtotal + line.totalAmount);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => Number(a.key === 'none') - Number(b.key === 'none'));
}

/** Ô CSV (RFC 4180): bọc nháy khi có dấu phẩy, nháy hoặc xuống dòng. Số giữ 2 số lẻ khi có lẻ. */
const cell = (v: string | number | null | undefined): string => {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : v;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const row = (...cells: (string | number | null | undefined)[]) => cells.map(cell).join(',');
/** BOM UTF-8 để Excel đọc đúng tiếng Việt. */
const BOM = String.fromCharCode(0xfeff);

/** Xuất dự toán ra CSV (mở được bằng Excel): đầu dự toán, dòng theo NCC kèm tổng phụ, tổng thu/chi. */
export function buildCostEstimateCsv(d: CostEstimateDetail): string {
  const rows = [
    row('Dự toán', d.estimateNumber, 'Phiên bản', d.versionNumber),
    row('Báo giá', `${d.quotationNumber} v${d.quotationVersionNumber}`, 'Phương án', d.optionCode ?? ''),
    row('Số khách', d.payingGuestCount, 'FOC', d.focGuestCount),
    row(
      'Tiền tệ',
      d.currencyCode,
      'Tỷ giá',
      `${d.exchangeRate} ${d.exchangeRateBaseCurrency}/${d.currencyCode}`,
    ),
    '',
    row('NCC', 'Ngày', 'Dịch vụ', 'Nhóm', 'Số lượng', 'Số lần', 'Đơn vị', 'Đơn giá', 'Thành tiền'),
  ];
  for (const g of groupBySupplier(d.lines)) {
    for (const l of g.lines)
      rows.push(
        row(
          g.supplierName,
          l.dayNumber,
          l.description,
          l.categoryName,
          l.quantity,
          l.occurrenceCount,
          l.unit,
          l.unitPrice,
          l.totalAmount,
        ),
      );
    rows.push(row(`Cộng ${g.supplierName}`, '', '', '', '', '', '', '', g.subtotal));
  }
  rows.push(
    '',
    row('Tổng chi dự kiến', '', '', '', '', '', '', '', d.estimatedCost),
    row('Doanh thu dự kiến', '', '', '', '', '', '', '', d.estimatedReceipts),
    row('Chênh lệch', '', '', '', '', '', '', '', d.estimatedDifference),
  );
  return BOM + rows.join('\r\n') + '\r\n';
}
