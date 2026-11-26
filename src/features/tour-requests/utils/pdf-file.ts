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
