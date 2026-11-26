import { readXlsxEntries } from '@/lib/xlsx';
import { readGuestArchive } from './guest-xlsx-archive';
import { cellPosition, firstGuestSheet, xml, tags } from './guest-xlsx-xml';
import { guestImageCells } from './guest-xlsx-images';
import { parseGuestGrid } from './guest-import';
import { prepareGuestPhoto, type PreparedPhoto } from './guest-photo';
import { guestExtraFields } from './guest-import-fields';
export type WorkbookGuest = ReturnType<typeof parseGuestGrid>[number] & {
  images?: { passport?: PreparedPhoto; portrait?: PreparedPhoto };
};
export async function readGuestWorkbook(buffer: ArrayBuffer): Promise<WorkbookGuest[]> {
  if (buffer.byteLength > 20 * 1024 * 1024) throw new Error('Tệp Excel tối đa 20 MB');
  const files = await readGuestArchive(buffer),
    sheetPath = firstGuestSheet(files),
    sheet = xml(files, sheetPath);
  for (const row of tags(sheet, 'row'))
    if (Number(row.getAttribute('r')) > 10000)
      throw new Error('Mẫu nhập khách chỉ hỗ trợ tối đa 10.000 dòng kể cả dòng trống');
  for (const cell of tags(sheet, 'c')) {
    const p = cellPosition(cell.getAttribute('r') ?? '');
    if (p && (p.col > 199 || p.row > 10000)) throw new Error('Sheet chứa ô quá xa vùng nhập dữ liệu');
  }
  const grid = readXlsxEntries(files);
  const header = grid[0] ?? [];
  const dateColumns = new Set([
    2,
    5,
    6,
    ...guestExtraFields.filter((f) => f.type === 'date').map((f) => header.indexOf(f.label)),
  ]);
  if (
    tags(xml(files, 'xl/workbook.xml'), 'workbookPr')[0]
      ?.getAttribute('date1904')
      ?.match(/^(1|true)$/)
  ) {
    for (const cell of tags(sheet, 'c')) {
      const pos = cellPosition(cell.getAttribute('r') ?? '');
      if (!pos || !dateColumns.has(pos.col) || ['s', 'inlineStr'].includes(cell.getAttribute('t') ?? ''))
        continue;
      const value = grid[pos.row - 1]?.[pos.col];
      if (value && /^\d+(?:\.\d+)?$/.test(value)) grid[pos.row - 1][pos.col] = String(Number(value) + 1462);
    }
  }
  const passport = header.findIndex((h) => h.trim() === 'Ảnh hộ chiếu'),
    portrait = header.findIndex((h) => h.trim() === 'Ảnh chân dung');
  const columns = new Set([passport, portrait].filter((c) => c >= 0)),
    images = guestImageCells(files, sheetPath, columns);
  for (const key of images.keys()) {
    const row = Number(key.split(':')[0]);
    if (!String(grid[row - 1]?.[0] ?? '').trim())
      throw new Error(`Dòng ${row}: ảnh chưa có khách, cần điền họ tên`);
  }
  const rows: WorkbookGuest[] = parseGuestGrid(grid);
  let total = 0;
  for (const row of rows) {
    for (const [slot, col] of [
      ['passport', passport],
      ['portrait', portrait],
    ] as const) {
      if (col < 0) continue;
      const path = images.get(row.sourceRow + ':' + col);
      if (!path) {
        if (String(grid[row.sourceRow - 1]?.[col] ?? '').trim())
          throw new Error(
            `Dòng ${row.sourceRow}: chèn ảnh vào ô ${slot === 'passport' ? 'Ảnh hộ chiếu' : 'Ảnh chân dung'}, không nhập tên tệp/liên kết`,
          );
        continue;
      }
      const bytes = files.get(path)!;
      const image = await prepareGuestPhoto(
        new Blob([bytes as BlobPart]),
        `${slot}-${row.fullName.slice(0, 60)}.jpg`,
      );
      total += image.size;
      if (total > 12 * 1024 * 1024)
        throw new Error('Tổng ảnh tối đa 12 MB mỗi lần nhập; chia nhỏ file để nhập tiếp');
      row.images ??= {};
      row.images[slot] = image;
    }
  }
  return rows;
}
export function guestImportPayload(rows: WorkbookGuest[]) {
  return rows.map(({ sourceRow: _, images, ...guest }) => ({
    ...guest,
    ...(images
      ? {
          images: Object.fromEntries(
            Object.entries(images).map(([key, img]) => [
              key,
              { name: img!.name, contentBase64: img!.contentBase64 },
            ]),
          ),
        }
      : {}),
  }));
}
