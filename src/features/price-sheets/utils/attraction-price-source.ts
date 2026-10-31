/** URL nguồn là một dòng tham khảo trong điều kiện giá, không phải file hợp đồng. */
const PREFIX = 'Tài liệu tham khảo: ';
export function splitPriceSource(conditions: string | null) {
  const lines = (conditions ?? '').split('\n');
  const last = lines.at(-1) ?? '';
  const candidate = last.startsWith(PREFIX) ? last.slice(PREFIX.length) : '';
  if (/^https:\/\/\S+$/i.test(candidate)) return { note: lines.slice(0, -1).join('\n'), url: candidate };
  return { note: conditions ?? '', url: undefined };
}
export function joinPriceSource(note: string, url?: string) {
  return [note.trim(), url ? `${PREFIX}${url}` : ''].filter(Boolean).join('\n');
}
