/**
 * Đọc mã tour dễ đọc (khớp BE tour-code.ts): TM-0131 = Tour Mẫu số 131; TM-0131-BS2 = Bản Sao thứ 2
 * của tour TM-0131. Không cần cột DB — tour gốc suy ra từ mã.
 */
export const CODE_HINT = 'TM = Tour mẫu · BS = Bản sao';

export function copyInfo(code: string): { rootCode: string; rootId: number; copyNo: number } | null {
  const m = /^(TM-(\d+))-BS(\d+)$/.exec(code);
  return m ? { rootCode: m[1]!, rootId: Number(m[2]), copyNo: Number(m[3]) } : null;
}

const VARIANT = /\s+(normal|premium|deluxe|standard)$/i;
const COPY_SUFFIX = /(\s+[–-]\s+Bản sao \d+|\s+\(bản sao\))+$/i;

/** Tên gốc bỏ đuôi bản sao và hạng (Normal/Premium…) để gợi ý tên bản sao theo hạng. */
export function baseName(name: string) {
  return name.replace(COPY_SUFFIX, '').trim().replace(VARIANT, '').trim();
}
