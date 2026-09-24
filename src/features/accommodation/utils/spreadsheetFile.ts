import { buildXlsx, readXlsx, type CellValue, type XlsxOptions } from './xlsx';

/**
 * Cổng đọc/ghi bảng tính dạng lưới ô — phần còn lại của app không cần biết định dạng file.
 * Ghi: .xlsx. Đọc: .xlsx, hoặc .csv/.txt (UTF-8 / UTF-16, phân cách Tab ; ,) khi đối tác lưu dạng văn bản.
 */
export type Grid = string[][];
export type { CellValue, XlsxOptions };

export function downloadXlsx(grid: CellValue[][], fileName: string, options: XlsxOptions): void {
  const url = URL.createObjectURL(buildXlsx(grid, options));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readGrid(file: File): Promise<Grid> {
  const buffer = await file.arrayBuffer();
  const b = new Uint8Array(buffer);
  if (b[0] === 0x50 && b[1] === 0x4b) return readXlsx(buffer); // "PK" = zip = .xlsx
  if (b[0] === 0xd0 && b[1] === 0xcf) {
    throw new Error('File .xls (Excel 97-2003) chưa được hỗ trợ. Trong Excel chọn File → Save As → "Excel Workbook (*.xlsx)".');
  }
  return readText(buffer);
}

// ─────────────── Dự phòng: file văn bản CSV / TXT ───────────────

const DELIMITERS = ['\t', ';', ','] as const;

function decode(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b.subarray(2));
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b.subarray(2));
  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return new TextDecoder('utf-8').decode(b.subarray(3));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    return new TextDecoder('windows-1258').decode(b);
  }
}

/** Tách văn bản thành lưới ô, hỗ trợ ô có ngoặc kép / xuống dòng bên trong. */
function parseDelimited(text: string, delimiter: string): Grid {
  const rows: Grid = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell === '') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function readText(buffer: ArrayBuffer): Grid {
  let text = decode(new Uint8Array(buffer));

  // Excel có thể thêm dòng "sep=;" ở đầu file
  let delimiter: string | undefined;
  const sepMatch = /^sep=(.)\r?\n/.exec(text);
  if (sepMatch) {
    delimiter = sepMatch[1];
    text = text.slice(sepMatch[0].length);
  }
  if (!delimiter) {
    const sample = text.split(/\r?\n/).slice(0, 10).join('\n');
    delimiter = DELIMITERS.reduce((best, d) => (sample.split(d).length > sample.split(best).length ? d : best));
  }
  return parseDelimited(text, delimiter);
}
