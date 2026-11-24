import { readZip, writeZip } from './zip';

/**
 * Đọc sheet đầu tiên / tạo file .xlsx (Office Open XML) tối giản, không cần thư viện.
 * Port từ SEP490 (features/accommodation/utils/xlsx.ts).
 * Chỉ lấy GIÁ TRỊ ô (bỏ qua định dạng, công thức lấy kết quả đã tính).
 */

export type CellValue = string | number;

const NS_ALL = '*';
const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

const byTag = (node: Document | Element, tag: string) => Array.from(node.getElementsByTagNameNS(NS_ALL, tag));

function parseXml(files: Map<string, Uint8Array>, path: string): Document | undefined {
  const data = files.get(path);
  return data && new DOMParser().parseFromString(new TextDecoder().decode(data), 'application/xml');
}

/** "AB12" → chỉ số cột 0-based (AB → 27) */
function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/i.exec(ref)?.[0].toUpperCase() ?? 'A';
  return [...letters].reduce((acc, ch) => acc * 26 + ch.charCodeAt(0) - 64, 0) - 1;
}

function firstSheetPath(files: Map<string, Uint8Array>): string {
  const workbook = parseXml(files, 'xl/workbook.xml');
  const rels = parseXml(files, 'xl/_rels/workbook.xml.rels');
  const sheetEl = workbook && byTag(workbook, 'sheet')[0];
  // thuộc tính r:id — prefix có thể khác nhau tuỳ phần mềm tạo file
  const relId =
    sheetEl && Array.from(sheetEl.attributes).find((a) => a.localName === 'id' && a.namespaceURI)?.value;
  const target =
    rels &&
    byTag(rels, 'Relationship')
      .find((r) => r.getAttribute('Id') === relId)
      ?.getAttribute('Target');
  if (!target) return 'xl/worksheets/sheet1.xml';
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`;
}

/** Nối text của 1 phần tử (bỏ phần phiên âm <rPh>). */
const textOf = (el: Element) =>
  byTag(el, 't')
    .filter((t) => t.parentElement?.localName !== 'rPh')
    .map((t) => t.textContent ?? '')
    .join('');

export async function readXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const files = await readZip(buffer);
  return readXlsxEntries(files);
}
export function readXlsxEntries(files: Map<string, Uint8Array>): string[][] {
  const sharedDoc = parseXml(files, 'xl/sharedStrings.xml');
  const shared = sharedDoc ? byTag(sharedDoc, 'si').map(textOf) : [];

  const sheet = parseXml(files, firstSheetPath(files));
  if (!sheet) throw new Error('Không tìm thấy sheet dữ liệu trong file Excel');

  const grid: string[][] = [];
  byTag(sheet, 'row').forEach((rowEl, i) => {
    const rowIndex = Number(rowEl.getAttribute('r') ?? i + 1) - 1;
    const row: string[] = [];
    byTag(rowEl, 'c').forEach((c, j) => {
      const ref = c.getAttribute('r');
      const col = ref ? columnIndex(ref) : j;
      const type = c.getAttribute('t');
      const raw = byTag(c, 'v')[0]?.textContent ?? '';
      const value = type === 's' ? (shared[Number(raw)] ?? '') : type === 'inlineStr' ? textOf(c) : raw;
      while (row.length < col) row.push('');
      row[col] = value;
    });
    grid[rowIndex] = row;
  });
  return Array.from(grid, (r) => r ?? []);
}

// ───────────────────────────── Ghi file ─────────────────────────────

export interface XlsxOptions {
  sheetName: string;
  boldRows?: number[]; // chỉ số dòng 0-based in đậm (vd: dòng tiêu đề)
  colWidths?: number[]; // độ rộng cột (số ký tự)
  freezeRows?: number; // cố định N dòng đầu khi cuộn
}

const escapeXml = (s: string) =>
  s
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function columnName(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  }
  return name;
}

// Style: 0 = mặc định, 1 = in đậm, 2 = số có phân cách nghìn (#,##0)
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${MAIN_NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function sheetXml(
  grid: CellValue[][],
  { boldRows = [], colWidths = [], freezeRows = 0 }: XlsxOptions,
): string {
  const pane =
    freezeRows > 0
      ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRows}" topLeftCell="A${freezeRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
      : '';
  const cols = colWidths.length
    ? `<cols>${colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    : '';
  const rows = grid
    .map((row, r) => {
      const cells = row
        .map((value, c) => {
          const ref = `${columnName(c)}${r + 1}`;
          if (typeof value === 'number') return `<c r="${ref}" s="2"><v>${value}</v></c>`;
          if (value === '') return '';
          const style = boldRows.includes(r) ? ' s="1"' : '';
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
        })
        .join('');
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${MAIN_NS}">${pane}${cols}<sheetData>${rows}</sheetData></worksheet>`;
}

export function buildXlsx(grid: CellValue[][], options: XlsxOptions): Blob {
  const sheetName = escapeXml(options.sheetName.slice(0, 31));
  return writeZip([
    {
      name: '[Content_Types].xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    },
    {
      name: '_rels/.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${MAIN_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml(grid, options) },
    { name: 'xl/styles.xml', content: STYLES_XML },
  ]);
}
