import type { PricePreviewRow } from '../services/tour-quotation.api';
import { unitLabel } from './tour-items';

export type PreviewTone = 'ok' | 'wait' | 'warn';

const day = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const money = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

/** Nhãn ngắn cho từng dòng trong bảng xác nhận (khớp trạng thái BE trả về). */
export function previewLabel(row: PricePreviewRow): { tone: PreviewTone; text: string; hint?: string } {
  switch (row.status) {
    case 'PRICED':
      return {
        tone: 'ok',
        text: `${money(row.price!.netPrice)} ${row.price!.currencyCode}/${unitLabel(row.price!.pricingUnit)}`,
        hint: row.price!.supplierName ?? undefined,
      };
    case 'NO_LINK':
      return { tone: 'wait', text: 'Chưa liên kết NCC', hint: 'Chọn NCC & giá, hoặc nhập giá trong báo giá' };
    case 'NO_PRICE':
      return { tone: 'warn', text: `Không có giá hiệu lực ${day(row.date)}`, hint: 'Sẽ chờ giá' };
    case 'MULTIPLE':
      return { tone: 'warn', text: 'Nhiều giá cùng khớp', hint: 'Chọn một giá' };
    case 'INCOMPLETE':
      return { tone: 'warn', text: 'Giá thiếu thông tin', hint: 'Kiểm tra lại Kho giá' };
  }
}

export function previewSummary(rows: PricePreviewRow[]) {
  const priced = rows.filter((r) => r.status === 'PRICED').length;
  return { priced, pending: rows.length - priced, total: rows.length };
}
