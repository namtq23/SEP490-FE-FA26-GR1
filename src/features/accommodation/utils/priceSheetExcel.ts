import type { Hotel, MarketSegment, PriceCell, PriceSheet, Season } from '../services/price.types';
import type { CellValue, Grid, XlsxOptions } from './spreadsheetFile';

/**
 * Chuyển ma trận giá ↔ lưới ô bảng tính (mỗi dòng = 1 ô giá Hạng phòng × Phân khúc).
 * Thuần logic, không phụ thuộc định dạng file (CSV/XLSX) hay React.
 */

const HEADERS = [
  'Mã hạng phòng',
  'Hạng phòng',
  'Mã phân khúc',
  'Phân khúc',
  'Giá chung (VND)',
  'Giá offer (VND)',
  'Phụ thu (VND)',
  'Ghi chú',
] as const;
const [COL_ROOM, , COL_SEGMENT, , COL_COMMON, COL_OFFER, COL_SURCHARGE, COL_NOTE] = HEADERS;
const META_TAG = '#META';

interface PriceGridContext {
  hotel: Hotel;
  season: Season;
  segments: MarketSegment[];
  sheet?: PriceSheet;
}

export interface CellChange {
  roomName: string;
  segmentName: string;
  before?: PriceCell;
  after: PriceCell;
}

export interface ImportIssue {
  row?: number; // số dòng trong Excel (bắt đầu từ 1)
  message: string;
}

export interface ImportResult {
  changes: CellChange[];
  unchangedCount: number;
  errors: ImportIssue[];
  warnings: ImportIssue[];
}

const findCell = (cells: PriceCell[] | undefined, roomTypeId: string, segmentId: string) =>
  cells?.find((c) => c.roomTypeId === roomTypeId && c.segmentId === segmentId);

const moneyValue = (n?: number): CellValue => n ?? '';

/** Định dạng file xuất: in đậm & cố định dòng tiêu đề (dòng thứ 4), độ rộng từng cột. */
export const PRICE_XLSX_OPTIONS: XlsxOptions = {
  sheetName: 'Bảng giá',
  boldRows: [0, 3],
  freezeRows: 4,
  colWidths: [16, 26, 14, 24, 17, 17, 15, 40],
};

export function buildPriceGrid({ hotel, season, segments, sheet }: PriceGridContext): CellValue[][] {
  const rows: CellValue[][] = [
    ['# Bảng giá lưu trú', `${hotel.name} — ${season.name} (${season.fromDate} - ${season.toDate})`],
    [META_TAG, `hotelId=${hotel.id}`, `seasonId=${season.id}`],
    ['# Hướng dẫn: chỉ sửa các cột Giá chung / Giá offer / Phụ thu / Ghi chú. Không sửa cột Mã. Giá là số nguyên VND, để trống nếu không có.'],
    [...HEADERS],
  ];
  for (const room of hotel.roomTypes) {
    for (const seg of segments) {
      const cell = findCell(sheet?.cells, room.id, seg.id);
      rows.push([
        room.id,
        room.name,
        seg.id,
        seg.name,
        moneyValue(cell?.commonPrice),
        moneyValue(cell?.offerPrice),
        moneyValue(cell?.surcharge),
        cell?.note ?? '',
      ]);
    }
  }
  return rows;
}

/** "1.800.000 ₫", "1,800,000.00", "1800000" → 1800000; trống → undefined; sai → NaN */
function parseMoney(raw: string | undefined): number | undefined {
  let s = (raw ?? '').replace(/\s|₫|đ|vnd/gi, '');
  if (s === '') return undefined;
  s = s.replace(/[.,]\d{1,2}$/, ''); // phần thập phân do Excel thêm
  s = s.replace(/[.,]/g, '');
  return /^\d+$/.test(s) ? Number(s) : NaN;
}

const sameCell = (a: PriceCell | undefined, b: PriceCell) =>
  a !== undefined &&
  a.commonPrice === b.commonPrice &&
  a.offerPrice === b.offerPrice &&
  a.surcharge === b.surcharge &&
  (a.note ?? '') === (b.note ?? '');

export function parsePriceGrid(grid: Grid, { hotel, season, segments, sheet }: PriceGridContext): ImportResult {
  const result: ImportResult = { changes: [], unchangedCount: 0, errors: [], warnings: [] };
  const cellAt = (row: string[], col: number) => (row[col] ?? '').trim();

  const metaRow = grid.find((r) => cellAt(r, 0) === META_TAG);
  if (metaRow) {
    const meta = Object.fromEntries(metaRow.slice(1).map((m) => m.trim().split('=')));
    if (meta.hotelId !== hotel.id || meta.seasonId !== season.id) {
      result.errors.push({
        message: `File này thuộc khách sạn/mùa khác (${meta.hotelId} / ${meta.seasonId}). Hãy chọn đúng khách sạn "${hotel.name}" và mùa "${season.name}" hoặc xuất lại file mẫu.`,
      });
      return result;
    }
  } else {
    result.warnings.push({ message: 'Không thấy dòng #META — sẽ đối chiếu theo cột Mã hạng phòng / Mã phân khúc.' });
  }

  const headerIndex = grid.findIndex((r) => cellAt(r, 0) === COL_ROOM);
  if (headerIndex < 0) {
    result.errors.push({ message: `Không tìm thấy dòng tiêu đề (cột đầu tiên phải là "${COL_ROOM}").` });
    return result;
  }
  const header = grid[headerIndex].map((h) => h.trim());
  const col = (name: string) => header.indexOf(name);
  const missingCols = [COL_ROOM, COL_SEGMENT, COL_COMMON].filter((c) => col(c) < 0);
  if (missingCols.length > 0) {
    result.errors.push({ row: headerIndex + 1, message: `Thiếu cột bắt buộc: ${missingCols.join(', ')}` });
    return result;
  }

  const seen = new Set<string>();
  grid.slice(headerIndex + 1).forEach((row, i) => {
    const rowNum = headerIndex + 2 + i;
    if (row.every((c) => c.trim() === '') || cellAt(row, 0).startsWith('#')) return;

    const room = hotel.roomTypes.find((r) => r.id === cellAt(row, col(COL_ROOM)));
    const seg = segments.find((s) => s.id === cellAt(row, col(COL_SEGMENT)));
    if (!room || !seg) {
      result.errors.push({ row: rowNum, message: `Mã hạng phòng/phân khúc không tồn tại: "${cellAt(row, col(COL_ROOM))}" / "${cellAt(row, col(COL_SEGMENT))}"` });
      return;
    }
    const key = `${room.id}|${seg.id}`;
    if (seen.has(key)) {
      result.errors.push({ row: rowNum, message: `Trùng dòng ${room.name} × ${seg.name}` });
      return;
    }
    seen.add(key);

    const common = parseMoney(row[col(COL_COMMON)]);
    const offer = col(COL_OFFER) >= 0 ? parseMoney(row[col(COL_OFFER)]) : undefined;
    const surcharge = col(COL_SURCHARGE) >= 0 ? parseMoney(row[col(COL_SURCHARGE)]) : undefined;
    if (common === undefined || common <= 0) {
      result.errors.push({ row: rowNum, message: `${room.name} × ${seg.name}: thiếu Giá chung` });
      return;
    }
    if ([common, offer, surcharge].some((v) => Number.isNaN(v))) {
      result.errors.push({ row: rowNum, message: `${room.name} × ${seg.name}: giá không phải số hợp lệ` });
      return;
    }
    if (offer !== undefined && offer > common) {
      result.warnings.push({ row: rowNum, message: `${room.name} × ${seg.name}: Giá offer cao hơn Giá chung` });
    }

    const note = col(COL_NOTE) >= 0 ? cellAt(row, col(COL_NOTE)) : '';
    const after: PriceCell = {
      roomTypeId: room.id,
      segmentId: seg.id,
      commonPrice: common,
      offerPrice: offer,
      surcharge,
      note: note || undefined,
    };
    const before = findCell(sheet?.cells, room.id, seg.id);
    if (sameCell(before, after)) result.unchangedCount++;
    else result.changes.push({ roomName: room.name, segmentName: seg.name, before, after });
  });

  const missing = hotel.roomTypes.length * segments.length - seen.size;
  if (missing > 0 && result.errors.length === 0) {
    result.warnings.push({ message: `${missing} ô giá không có trong file — sẽ giữ nguyên giá hiện tại.` });
  }
  return result;
}
