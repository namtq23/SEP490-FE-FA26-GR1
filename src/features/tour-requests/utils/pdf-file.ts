/** BE nhận PDF tối đa 10 MB (spec BE-AIR-10). */
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

/** Lý do không gửi được file (null = hợp lệ). */
export function pdfFileProblem(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) return 'Chỉ nhận file PDF. File Word/ảnh: mở ra, copy nội dung rồi dán vào ô.';
  if (file.size === 0) return 'File PDF rỗng.';
  if (file.size > MAX_PDF_BYTES) return 'File PDF tối đa 10 MB.';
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

/** Tóm tắt AI đã dựa vào trang nào: "18 trang · chữ trang 11–18 · đọc từ ảnh trang 1–10." */
export function pdfSummary(r: {
  pages: number;
  textPages: number[];
  ocrPages: number[];
  emptyPages: number[];
}): string {
  const parts = [`${r.pages} trang`];
  if (r.textPages.length) parts.push(`chữ trang ${pageList(r.textPages)}`);
  if (r.ocrPages.length) parts.push(`đọc từ ảnh trang ${pageList(r.ocrPages)}`);
  if (r.emptyPages.length) parts.push(`ảnh không có chữ trang ${pageList(r.emptyPages)}`);
  return `${parts.join(' · ')}.`;
}
