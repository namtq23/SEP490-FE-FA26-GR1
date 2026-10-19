import type { Currency, Id } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import { netPrice, validatePriceInput, type PriceValidation } from './cell-price';
import type { GridPos } from './grid-nav';
import { classifyPatch, netAfter, type DiffRow } from './sheet-diff';

/**
 * Dán khối (Ctrl+V) và chép vùng (Ctrl+C) trong ma trận giá.
 * Clipboard dạng TSV (Excel/Google Sheets): dòng cách bằng xuống dòng, ô cách bằng Tab.
 */

/** Tách nội dung clipboard thành lưới chuỗi; bỏ dòng trống cuối do Excel thêm vào. */
export function parseClipboardGrid(text: string): string[][] {
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (normalized.trim() === '') return [];
  return normalized.split('\n').map((line) => line.split('\t'));
}

/**
 * Đọc giá gõ tay / dán: số thô (3640000, 14.5) hoặc định dạng vi-VN (3.640.000, 14,50).
 * Với VND, "3.640.000" là phân cách nghìn chứ không phải số lẻ.
 */
export function parsePriceText(raw: string, currency: Currency): PriceValidation {
  const text = raw.trim().replace(/\s|₫|US\$|đ/gi, '');
  const plainNumber = /^\d+(\.\d+)?$/.test(text);
  const vndThousands = currency === 'VND' && /^\d{1,3}(\.\d{3})+$/.test(text);
  if (plainNumber && !vndThousands) return validatePriceInput(Number(text), currency);
  return validatePriceInput(text, currency);
}

/** Trường giá bị sửa khi sửa NET: offer nếu ô đang có offer, ngược lại giá chung. */
export function netField(cell: Pick<PriceCell, 'offerPrice'> | undefined): 'offerPrice' | 'commonPrice' {
  return cell?.offerPrice != null && cell.offerPrice > 0 ? 'offerPrice' : 'commonPrice';
}

export function netPatch(
  serviceItemId: Id,
  segmentId: Id,
  cell: PriceCell | undefined,
  value: number | null,
): PriceCellPatch {
  return { serviceItemId, segmentId, [netField(cell)]: value };
}

export interface PasteContext {
  items: ServiceItem[];
  segments: MarketSegment[];
  currency: Currency;
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
}

/** Dán lưới bắt đầu từ ô đang chọn → các dòng cho DiffDialog (lỗi không áp được). */
export function pasteToDiff(grid: string[][], start: GridPos, ctx: PasteContext): DiffRow[] {
  const rows: DiffRow[] = [];
  grid.forEach((line, i) => {
    line.forEach((raw, j) => {
      const value = raw.trim();
      if (value === '') return;
      const item = ctx.items[start.row + i];
      const seg = ctx.segments[start.col + j];
      const rowNumber = i + 1;
      if (!item || !seg) {
        rows.push({
          rowNumber,
          serviceLabel: 'Ngoài ma trận',
          segmentLabel: '—',
          status: 'error',
          error: `Dòng ${rowNumber}, cột ${j + 1}: nằm ngoài ma trận`,
          oldNet: null,
          newNet: null,
        });
        return;
      }
      const existing = ctx.cellAt(item.id, seg.id);
      const parsed = parsePriceText(value, ctx.currency);
      const base = {
        rowNumber,
        serviceItemId: item.id,
        serviceLabel: item.name,
        segmentId: seg.id,
        segmentLabel: seg.name,
        oldNet: netPrice(existing),
      };
      if (!parsed.ok) {
        rows.push({
          ...base,
          status: 'error',
          error: `Dòng ${rowNumber}: '${value}' — ${parsed.message.toLowerCase()}`,
          newNet: null,
        });
        return;
      }
      const patch = netPatch(item.id, seg.id, existing, parsed.value);
      rows.push({
        ...base,
        status: classifyPatch(existing, patch),
        newNet: netAfter(existing, patch),
        patch,
      });
    });
  });
  return rows;
}

/** Vùng chọn → TSV để dán sang Excel (giá là số thô, ô trống để trống). */
export function toTsv(values: (number | null)[][]): string {
  return values.map((line) => line.map((v) => (v === null ? '' : String(v))).join('\t')).join('\n');
}
