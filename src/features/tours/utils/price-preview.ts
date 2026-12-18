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
    case 'UNIT_MISMATCH':
      return {
        tone: 'warn',
        text: `Giá tính theo ${unitLabel(row.price!.pricingUnit)}, dòng đang theo ${unitLabel(row.rowUnit)}`,
        hint: 'Đổi đơn vị hoặc chọn giá khác, nếu không dòng sẽ chờ giá',
      };
  }
}

export function previewSummary(rows: PricePreviewRow[]) {
  const priced = rows.filter((r) => r.status === 'PRICED').length;
  return { priced, pending: rows.length - priced, total: rows.length };
}

const UNIT_ALIASES: Record<string, string> = {
  PAX: 'PERSON',
  KHACH: 'PERSON',
  NGUOI: 'PERSON',
  SUAT: 'MEAL',
  VE: 'TICKET',
  PHONG: 'ROOM',
  BAN: 'TABLE',
  XE: 'VEHICLE',
  CHUYEN: 'TRIP',
  DOAN: 'GROUP',
  GOI: 'PACKAGE',
};
const normalizeUnit = (unit: string) => {
  const key = unit
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/Đ/g, 'D');
  return UNIT_ALIASES[key] ?? key;
};

/**
 * Cùng quy tắc BE (tour-quotation-unit.ts) khi tạo báo giá: đơn vị dòng có dùng được giá trong Kho giá không.
 * Suất ăn/vé khớp giá theo khách; xe theo chuyến khớp giá gói của tuyến; xe/ngày thì không.
 */
export function quoteUnitsMatch(unit: string, pricingUnit: string, category: string | null): boolean {
  const a = normalizeUnit(unit);
  const b = normalizeUnit(pricingUnit);
  if (a === b) return true;
  if (category === 'TRANSPORT' && [a, b].includes('TRIP') && [a, b].includes('PACKAGE')) return true;
  const perPerson = category === 'DINING' ? 'MEAL' : category === 'ATTRACTION' ? 'TICKET' : null;
  return (a === 'PERSON' && b === perPerson) || (b === 'PERSON' && a === perPerson);
}

/** Dòng xem trước có giá nhưng đơn vị đang chọn không khớp → UNIT_MISMATCH (không tính là tự có giá). */
export function checkPreviewUnit(
  row: PricePreviewRow | undefined,
  unit: string | null | undefined,
  category: string | null,
): PricePreviewRow | undefined {
  if (!row || row.status !== 'PRICED' || !row.price || !unit) return row;
  return quoteUnitsMatch(unit, row.price.pricingUnit, category) ? row : { ...row, status: 'UNIT_MISMATCH', rowUnit: unit };
}
