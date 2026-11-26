import { writeZip } from '@/lib/xlsx';
import { httpClient } from '@/lib/http-client';
import { readGuestArchive } from './guest-xlsx-archive';
import { firstGuestSheet, xml, tags } from './guest-xlsx-xml';
import { fullGuestHeaders } from './guest-import';
import { guestExtraFields } from './guest-import-fields';
import { normalizeProfile } from './guest-profile';
import type { Guest } from './types';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const column = (n: number) => {
  let s = '';
  for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
export function guestExportRow(g: Guest) {
  const p = normalizeProfile(g.profile);
  return [
    g.fullName,
    g.nationality,
    p.dateOfBirth,
    p.sex,
    p.passportNumber,
    p.passportIssuedOn,
    p.passportExpiresOn,
    g.needsVisa ? 'Có' : 'Không',
    g.documentNote,
    '',
    '',
    ...guestExtraFields.map((f) => f.options?.find(([v]) => v === p[f.key])?.[1] || p[f.key]),
  ];
}
export async function exportGuestWorkbook(groupId: number, guests: Guest[]) {
  const response = await fetch('/demo/group-operations/MAU_KHACH_VISA.xlsx', { cache: 'no-store' });
  if (!response.ok) throw new Error('Không tải được mẫu xuất Excel');
  const files = await readGuestArchive(await response.arrayBuffer());
  const sheetPath = firstGuestSheet(files),
    sheet = xml(files, sheetPath)!;
  const data = tags(sheet, 'sheetData')[0],
    rows = tags(data, 'row');
  const styles = tags(rows[1], 'c').map((c) => c.getAttribute('s') ?? '0');
  const prototype = rows[1];
  for (const row of rows.slice(1)) row.remove();
  guests.forEach((guest, i) => {
    const row = sheet.createElementNS(MAIN, 'row');
    row.setAttribute('r', String(i + 2));
    row.setAttribute('ht', prototype?.getAttribute('ht') ?? '100');
    row.setAttribute('customHeight', '1');
    guestExportRow(guest).forEach((value, col) => {
      const cell = sheet.createElementNS(MAIN, 'c');
      cell.setAttribute('r', column(col) + (i + 2));
      cell.setAttribute('s', styles[col] ?? '0');
      cell.setAttribute('t', 'inlineStr');
      const inline = sheet.createElementNS(MAIN, 'is'),
        text = sheet.createElementNS(MAIN, 't');
      // eslint-disable-next-line no-control-regex
      text.textContent = String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
      inline.append(text);
      cell.append(inline);
      row.append(cell);
    });
    data.append(row);
  });
  tags(sheet, 'dimension')[0]?.setAttribute(
    'ref',
    `A1:${column(fullGuestHeaders.length - 1)}${guests.length + 1}`,
  );
  const encoder = new TextEncoder(),
    serialize = (path: string, doc: Document) =>
      files.set(path, encoder.encode(new XMLSerializer().serializeToString(doc)));
  const imageCache = new Map<number, { mimeType: string; contentBase64: string }>();
  const anchors: string[] = [],
    rels: string[] = [];
  let total = 0;
  for (const [i, g] of guests.entries())
    for (const [col, id] of [
      [9, g.profile?.passportDocumentId],
      [10, g.profile?.portraitDocumentId],
    ] as const) {
      if (!id) continue;
      let image = imageCache.get(id);
      if (!image) {
        image = await httpClient.get(`/group-operations/${groupId}/documents/${id}`);
        imageCache.set(id, image!);
      }
      if (!image || !['image/jpeg', 'image/png'].includes(image.mimeType))
        throw new Error(`Ảnh của ${g.fullName} không hợp lệ`);
      const bytes = Uint8Array.from(atob(image.contentBase64), (c) => c.charCodeAt(0));
      total += bytes.length;
      if (bytes.length >= 2097152 || total > 12 * 1024 * 1024)
        throw new Error('Tổng ảnh xuất tối đa12 MB; mỗi ảnh dưới2 MB');
      const n = anchors.length + 1,
        ext = image.mimeType === 'image/png' ? 'png' : 'jpg';
      files.set(`xl/media/guest-${n}.${ext}`, bytes);
      rels.push(`<Relationship Id="rId${n}" Type="${OFFICE}/image" Target="../media/guest-${n}.${ext}"/>`);
      anchors.push(
        `<xdr:oneCellAnchor><xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${i + 1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${col === 9 ? 1714500 : 685800}" cy="857250"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${n}" name="Guest image ${n}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${n}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`,
      );
    }
  if (anchors.length) {
    files.set(
      'xl/drawings/guest-images.xml',
      encoder.encode(
        `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${OFFICE}">${anchors.join('')}</xdr:wsDr>`,
      ),
    );
    files.set(
      'xl/drawings/_rels/guest-images.xml.rels',
      encoder.encode(`<Relationships xmlns="${REL}">${rels.join('')}</Relationships>`),
    );
    const slash = sheetPath.lastIndexOf('/'),
      relPath = sheetPath.slice(0, slash + 1) + '_rels/' + sheetPath.slice(slash + 1) + '.rels';
    const relationships =
      xml(files, relPath) ??
      new DOMParser().parseFromString(`<Relationships xmlns="${REL}"/>`, 'application/xml');
    const id = 'guestImages',
      rel = relationships.createElementNS(REL, 'Relationship');
    rel.setAttribute('Id', id);
    rel.setAttribute('Type', OFFICE + '/drawing');
    rel.setAttribute('Target', '../drawings/guest-images.xml');
    relationships.documentElement.append(rel);
    serialize(relPath, relationships);
    const drawing = sheet.createElementNS(MAIN, 'drawing');
    drawing.setAttributeNS(OFFICE, 'r:id', id);
    sheet.documentElement.append(drawing);
    const types = xml(files, '[Content_Types].xml')!,
      ns = types.documentElement.namespaceURI!;
    for (const [ext, mime] of [
      ['jpg', 'image/jpeg'],
      ['png', 'image/png'],
    ])
      if (!tags(types, 'Default').some((e) => e.getAttribute('Extension') === ext)) {
        const el = types.createElementNS(ns, 'Default');
        el.setAttribute('Extension', ext);
        el.setAttribute('ContentType', mime);
        types.documentElement.append(el);
      }
    const override = types.createElementNS(ns, 'Override');
    override.setAttribute('PartName', '/xl/drawings/guest-images.xml');
    override.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.drawing+xml');
    types.documentElement.append(override);
    serialize('[Content_Types].xml', types);
  }
  serialize(sheetPath, sheet);
  const blob = writeZip([...files].map(([name, content]) => ({ name, content })));
  if (blob.size > 20 * 1024 * 1024) throw new Error('File xuất vượt quá20 MB');
  return blob;
}
