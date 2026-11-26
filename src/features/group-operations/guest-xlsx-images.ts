import { xml, tags, relationships, relationId, cellPosition } from './guest-xlsx-xml';
// Microsoft XLSX local images: value metadata -> rich value -> richValueRel -> media.
function richImages(files: Map<string, Uint8Array>) {
  const metadata = xml(files, 'xl/metadata.xml');
  const valuesPart = ['xl/richData/rdrichvalue.xml', 'xl/richData/richValue.xml'].find((p) => files.has(p));
  if (!metadata || !valuesPart) return () => undefined;
  const values = tags(xml(files, valuesPart), 'rv');
  const structures = tags(xml(files, 'xl/richData/rdrichvaluestructure.xml'), 's');
  const relPart = 'xl/richData/richValueRel.xml',
    rels = relationships(files, relPart),
    images = tags(xml(files, relPart), 'rel').map((r) => rels.get(relationId(r)));
  const blocks = Array.from(tags(metadata, 'valueMetadata')[0]?.children ?? []).filter(
    (e) => e.localName === 'bk',
  );
  const types = tags(metadata, 'metadataType');
  const future = tags(metadata, 'futureMetadata').find((e) => e.getAttribute('name') === 'XLRICHVALUE');
  const futureBlocks = Array.from(future?.children ?? []).filter((e) => e.localName === 'bk');
  return (cell: Element) => {
    const index = Number(cell.getAttribute('vm'));
    if (!index) return undefined;
    const record = tags(blocks[index - 1], 'rc').find(
      (r) => types[Number(r.getAttribute('t')) - 1]?.getAttribute('name') === 'XLRICHVALUE',
    );
    if (!record) return undefined;
    const metaIndex = Number(record.getAttribute('v'));
    const richIndex = Number(tags(futureBlocks[metaIndex], 'rvb')[0]?.getAttribute('i') ?? metaIndex);
    const value = values[richIndex];
    const structure = structures[Number(value?.getAttribute('s'))];
    const keyIndex = tags(structure, 'k').findIndex(
      (k) => k.getAttribute('n') === '_rvRel:LocalImageIdentifier',
    );
    return keyIndex < 0 ? undefined : images[Number(tags(value, 'v')[keyIndex]?.textContent)];
  };
}
export function guestImageCells(
  files: Map<string, Uint8Array>,
  sheetPath: string,
  imageColumns: Set<number>,
) {
  const cells = new Map<string, string>();
  const sheet = xml(files, sheetPath);
  const sheetRels = relationships(files, sheetPath);
  const add = (row: number, col: number, path: string | undefined) => {
    if (!imageColumns.has(col) || row < 2) return;
    if (!path || !files.has(path)) throw new Error(`Dòng ${row}: không tìm thấy ảnh nhúng trong Excel`);
    const key = row + ':' + col;
    if (cells.has(key)) throw new Error(`Dòng ${row}: mỗi ô ảnh chỉ được chứa một ảnh`);
    cells.set(key, path);
  };
  for (const drawing of tags(sheet, 'drawing')) {
    const path = sheetRels.get(relationId(drawing));
    if (!path) continue;
    const doc = xml(files, path),
      rels = relationships(files, path);
    for (const anchor of [...tags(doc, 'twoCellAnchor'), ...tags(doc, 'oneCellAnchor')]) {
      const from = tags(anchor, 'from')[0];
      const row = Number(tags(from, 'row')[0]?.textContent) + 1,
        col = Number(tags(from, 'col')[0]?.textContent);
      const pictures = tags(anchor, 'pic');
      for (const pic of pictures) add(row, col, rels.get(relationId(tags(pic, 'blip')[0], 'embed')));
    }
  }
  const rich = richImages(files);
  const wpsPart = 'xl/cellimages.xml',
    wpsRels = relationships(files, wpsPart),
    wps = new Map<string, string | undefined>();
  for (const pic of tags(xml(files, wpsPart), 'pic'))
    wps.set(
      tags(pic, 'cNvPr')[0]?.getAttribute('name') ?? '',
      wpsRels.get(relationId(tags(pic, 'blip')[0], 'embed')),
    );
  for (const cell of tags(sheet, 'c')) {
    const pos = cellPosition(cell.getAttribute('r') ?? '');
    if (!pos || !imageColumns.has(pos.col) || pos.row < 2) continue;
    const formula = tags(cell, 'f')[0]?.textContent ?? '';
    const disp = /\bDISPIMG\(\s*"([^"]+)"/i.exec(formula);
    const path = rich(cell) ?? (disp ? wps.get(disp[1]) : undefined);
    if (path) add(pos.row, pos.col, path);
    else if (cell.hasAttribute('vm') || disp || /\bIMAGE\s*\(/i.test(formula))
      throw new Error(`Dòng ${pos.row}: ảnh cần được nhúng trong file, không dùng liên kết IMAGE(url)`);
  }
  return cells;
}
