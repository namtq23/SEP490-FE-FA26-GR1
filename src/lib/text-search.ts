/** Bỏ dấu + thường hoá để so khớp tìm kiếm: "Đà Nẵng" ~ "da nang". */
export function foldSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

/** true nếu `haystack` chứa `needle` sau khi bỏ dấu (chuỗi rỗng → true). */
export function matchesSearch(haystack: string, needle: string): boolean {
  const n = foldSearch(needle);
  return n === '' || foldSearch(haystack).includes(n);
}
