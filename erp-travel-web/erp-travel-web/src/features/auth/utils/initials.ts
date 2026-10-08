/** Chữ cái avatar: hai chữ đầu của họ tên rút gọn ("Phạm Ngọc Lan" → "NL", "Lê Minh" → "LM"). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const picked = parts.length >= 2 ? parts.slice(-2) : parts;
  return picked.map((p) => p.charAt(0).toUpperCase()).join('');
}
