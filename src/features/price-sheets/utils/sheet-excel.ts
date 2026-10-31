import type { CellValue } from '@/lib/xlsx';
import type { Currency } from '@/types/common';
import { formatFocPolicy, parseFocPolicy } from '@/features/quotes/utils/foc';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import { netPrice, validatePriceInput } from './cell-price';
import { classifyPatch, netAfter, type DiffRow } from './sheet-diff';

/**
 * Excel bảng giá dạng bảng: một dòng cho mỗi (mục dịch vụ × phân khúc), giá là số.
 * Nhập lại → DiffDialog với lỗi theo dòng: mã dịch vụ/phân khúc không tồn tại, trùng dòng, giá không hợp lệ.
 */
export const SHEET_EXCEL_HEADER = [
  'Mã dịch vụ',
  'Dịch vụ',
  'Mã phân khúc',
  'Phân khúc',
  'Giá chung',
  'Giá offer',
  'Phụ thu phòng đơn',
  'FOC NCC',
  'Giá km phát sinh',
  'Ghi chú',
];

export function buildSheetGrid(
  items: ServiceItem[],
  segments: MarketSegment[],
  cells: PriceCell[],
): CellValue[][] {
  const byKey = new Map(cells.map((c) => [`${c.serviceItemId}:${c.segmentId}`, c]));
  const rows: CellValue[][] = [SHEET_EXCEL_HEADER];
  for (const item of items) {
    for (const seg of segments) {
      const c = byKey.get(`${item.id}:${seg.id}`);
      rows.push([
        item.code,
        item.name,
        seg.code,
        seg.name,
        c?.commonPrice ?? '',
        c?.offerPrice ?? '',
        c?.singleSupplement ?? '',
        formatFocPolicy(c?.focPolicy, item.type),
        c?.extraKmPrice ?? '',
        c?.note ?? '',
      ]);
    }
  }
  return rows;
}

type Parsed = { ok: true; value: number | null } | { ok: false };

/** Ô số: số thô từ XML (3640000, 14.5) hoặc chữ định dạng vi-VN ("3.640.000", "14,50"). */
function parseNumberCell(raw: string | undefined, currency: Currency): Parsed {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, value: null };
  if (/^\d+(\.\d+)?$/.test(text) && !(currency === 'VND' && /^\d{1,3}(\.\d{3})+$/.test(text))) {
    const v = validatePriceInput(Number(text), currency);
    return v.ok ? { ok: true, value: v.value } : { ok: false };
  }
  const v = validatePriceInput(text, currency);
  return v.ok ? { ok: true, value: v.value } : { ok: false };
}

export function parseSheetGrid(
  grid: string[][],
  ctx: { items: ServiceItem[]; segments: MarketSegment[]; cells: PriceCell[]; currency: Currency },
): DiffRow[] {
  const itemByCode = new Map(ctx.items.map((i) => [i.code.trim().toLowerCase(), i]));
  const segByCode = new Map(ctx.segments.map((s) => [s.code.trim().toLowerCase(), s]));
  const cellByKey = new Map(ctx.cells.map((c) => [`${c.serviceItemId}:${c.segmentId}`, c]));
  const seen = new Map<string, number>();
  const rows: DiffRow[] = [];

  grid.slice(1).forEach((r, idx) => {
    const rowNumber = idx + 2;
    if (!r || r.every((v) => (v ?? '').trim() === '')) return;
    const [code = '', , segCode = ''] = r;
    const item = itemByCode.get(code.trim().toLowerCase());
    const seg = segByCode.get(segCode.trim().toLowerCase());
    const base = {
      rowNumber,
      serviceLabel: item?.name ?? code,
      segmentLabel: seg?.name ?? segCode,
      oldNet: null,
      newNet: null,
    };
    const fail = (error: string): DiffRow => ({
      ...base,
      serviceItemId: item?.id,
      segmentId: seg?.id,
      status: 'error',
      error,
    });

    if (!item) return void rows.push(fail(`Dòng ${rowNumber}: '${code}' không tồn tại`));
    if (!seg) return void rows.push(fail(`Dòng ${rowNumber}: mã phân khúc '${segCode}' không tồn tại`));
    const key = `${item.id}:${seg.id}`;
    const first = seen.get(key);
    if (first) return void rows.push(fail(`Dòng ${rowNumber}: trùng dòng ${first}`));
    seen.set(key, rowNumber);

    const nums = [4, 5, 6, 8].map((i) => parseNumberCell(r[i], ctx.currency));
    if (nums.some((n) => !n.ok)) return void rows.push(fail(`Dòng ${rowNumber}: giá không hợp lệ`));
    const [common, offer, single, km] = nums.map((n) => (n.ok ? n.value : null));
    if (item.type === 'attraction' && (single !== null || km !== null))
      return void rows.push(
        fail(`Dòng ${rowNumber}: vé tham quan không có phụ thu phòng đơn hoặc km phát sinh`),
      );
    const focText = (r[7] ?? '').trim();
    const foc = focText ? parseFocPolicy(focText) : null;
    if (focText && !foc) return void rows.push(fail(`Dòng ${rowNumber}: FOC không hợp lệ`));

    const patch: PriceCellPatch = {
      serviceItemId: item.id,
      segmentId: seg.id,
      commonPrice: common,
      offerPrice: offer,
      singleSupplement: single,
      focPolicy: foc,
      extraKmPrice: km,
      note: (r[9] ?? '').trim() || undefined,
    };
    const existing = cellByKey.get(key);
    rows.push({
      ...base,
      serviceItemId: item.id,
      segmentId: seg.id,
      status: classifyPatch(existing, patch),
      oldNet: netPrice(existing),
      newNet: netAfter(existing, patch),
      patch,
    });
  });
  return rows;
}

export function sheetFileName(supplierCode: string, seasonCode: string, version: number): string {
  return `Bang-gia_${supplierCode}_${seasonCode}_v${version}.xlsx`;
}
