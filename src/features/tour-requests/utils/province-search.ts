import { foldSearch } from '@/lib/text-search';

export interface ProvinceOption {
  id: number;
  name: string;
}

/** Bỏ tiền tố hành chính để "ha noi" khớp "Thành phố Hà Nội", "TP. Hồ Chí Minh". */
const PREFIX = /^(thanh pho|tp\.?|tinh)\s+/;
const core = (name: string) => foldSearch(name).replace(PREFIX, '');

/**
 * Lọc + xếp tỉnh theo chữ đang gõ (bỏ dấu): khớp đầu tên → khớp đầu một từ → chứa chuỗi; cùng mức thì theo
 * bảng chữ cái tiếng Việt. Chưa gõ gì → toàn bộ, theo bảng chữ cái.
 */
export function rankProvinces(options: readonly ProvinceOption[], query: string): ProvinceOption[] {
  const q = foldSearch(query);
  const scored: { option: ProvinceOption; rank: number }[] = [];
  for (const option of options) {
    const name = core(option.name);
    let rank: number;
    if (!q || name.startsWith(q)) rank = 0;
    else if (name.split(/[\s.\-–]+/).some((word) => word.startsWith(q))) rank = 1;
    else if (name.includes(q) || foldSearch(option.name).includes(q)) rank = 2;
    else continue;
    scored.push({ option, rank });
  }
  return scored
    .sort((a, b) => a.rank - b.rank || a.option.name.localeCompare(b.option.name, 'vi'))
    .map((s) => s.option);
}

/** Tỉnh trùng khít chữ đã gõ (bỏ dấu, bỏ tiền tố), để Enter/rời ô tự thêm khi gõ đủ tên. */
export function exactProvince(options: readonly ProvinceOption[], query: string) {
  const q = core(query);
  return q ? options.find((o) => core(o.name) === q) : undefined;
}

/** Thông báo cho chữ đang gõ dở mà chưa thêm được: không có trong danh mục, hoặc đã chọn rồi. */
export function provinceInputError(
  query: string,
  available: readonly ProvinceOption[],
  chosen: readonly ProvinceOption[],
): string | undefined {
  const text = query.trim();
  if (!text) return undefined;
  if (exactProvince(chosen, text)) return `“${text}” đã có trong danh sách.`;
  if (!rankProvinces(available, text).length)
    return `Không có tỉnh/thành “${text}” trong danh mục. Kiểm tra chính tả hoặc chọn trong danh sách.`;
  return undefined;
}
