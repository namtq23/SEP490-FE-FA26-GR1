export const tags = (node: Document | Element | undefined, name: string) =>
  node ? Array.from(node.getElementsByTagNameNS('*', name)) : [];
export function xml(files: Map<string, Uint8Array>, path: string) {
  const data = files.get(path);
  if (!data) return undefined;
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(data), 'application/xml');
  if (tags(doc, 'parsererror').length) throw new Error('XML trong file Excel bị hỏng');
  return doc;
}
export const relationId = (el: Element | undefined, name = 'id') =>
  el?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', name) ??
  el?.getAttribute('r:' + name) ??
  '';
export function relationships(files: Map<string, Uint8Array>, part: string) {
  const index = part.lastIndexOf('/'),
    folder = part.slice(0, index + 1),
    file = part.slice(index + 1);
  const result = new Map<string, string>();
  for (const rel of tags(xml(files, folder + '_rels/' + file + '.rels'), 'Relationship')) {
    if (rel.getAttribute('TargetMode') === 'External') continue;
    const target = rel.getAttribute('Target') ?? '';
    const stack = target.startsWith('/') ? [] : folder.split('/').filter(Boolean);
    for (const segment of target.split('/')) {
      if (!segment || segment === '.') continue;
      if (segment === '..') {
        if (!stack.length) throw new Error('Quan hệ XLSX không hợp lệ');
        stack.pop();
      } else stack.push(segment);
    }
    result.set(rel.getAttribute('Id') ?? '', stack.join('/'));
  }
  return result;
}
export function firstGuestSheet(files: Map<string, Uint8Array>) {
  const workbook = xml(files, 'xl/workbook.xml');
  const sheet = tags(workbook, 'sheet')[0];
  return relationships(files, 'xl/workbook.xml').get(relationId(sheet)) ?? 'xl/worksheets/sheet1.xml';
}
export function cellPosition(ref: string) {
  const m = /^([A-Z]+)([1-9]\d*)$/i.exec(ref);
  if (!m) return null;
  return {
    row: Number(m[2]),
    col: [...m[1].toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1,
  };
}
