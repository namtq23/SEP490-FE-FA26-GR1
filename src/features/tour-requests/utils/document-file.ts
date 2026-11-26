/** BE nhận file tối đa 10 MB (spec BE-AIR-10). */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
/** Đuôi/kiểu file chọn được: PDF và Word (.doc 97–2003, .docx). BE nhận loại theo nội dung. */
export const DOCUMENT_ACCEPT =
  'application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx';

/** Lý do không gửi được file (null = hợp lệ). */
export function documentFileProblem(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  if (!/\.(pdf|docx?)$/i.test(file.name))
    return 'Chỉ nhận file PDF hoặc Word (.doc, .docx). File ảnh/khác: mở ra, copy nội dung rồi dán vào ô.';
  if (file.size === 0) return 'File rỗng.';
  if (file.size > MAX_DOCUMENT_BYTES) return 'File tối đa 10 MB.';
  return null;
}

/** Nội dung file dạng base64 (không kèm tiền tố data URL). */
export async function fileToBase64(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** "1–3, 5" cho danh sách trang tăng dần. */
export function pageList(list: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) {
    let j = i;
    while (j + 1 < list.length && list[j + 1] === list[j]! + 1) j++;
    out.push(j > i ? `${list[i]}–${list[j]}` : String(list[i]));
    i = j;
  }
  return out.join(', ');
}

/**
 * Tóm tắt đã đọc từ đâu: PDF "18 trang · chữ trang 11–18 · đọc từ ảnh trang 1–10."; Word "File Word · lấy chữ và
 * bảng (ảnh trong file chưa đọc)."
 */
export function documentSummary(r: {
  kind: 'PDF' | 'DOC' | 'DOCX';
  pages: number;
  textPages: number[];
  ocrPages: number[];
  emptyPages: number[];
}): string {
  if (r.kind !== 'PDF') return 'File Word · lấy chữ và bảng (ảnh trong file chưa đọc).';
  const parts = [`${r.pages} trang`];
  if (r.textPages.length) parts.push(`chữ trang ${pageList(r.textPages)}`);
  if (r.ocrPages.length) parts.push(`đọc từ ảnh trang ${pageList(r.ocrPages)}`);
  if (r.emptyPages.length) parts.push(`ảnh không có chữ trang ${pageList(r.emptyPages)}`);
  return `${parts.join(' · ')}.`;
}
