/**
 * Giải mã file CSV feedback (UC-D06). Google Form xuất UTF-8; 问卷星 hoặc Excel bản tiếng Trung có thể
 * lưu GBK. Thử UTF-8 nghiêm ngặt trước, lỗi thì đọc lại bằng GBK (TextDecoder của trình duyệt hỗ trợ sẵn).
 */
export function decodeFeedbackBytes(bytes: ArrayBuffer): { text: string; encoding: 'utf-8' | 'gbk' } {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'utf-8' };
  } catch {
    return { text: new TextDecoder('gbk').decode(bytes), encoding: 'gbk' };
  }
}

/** Giới hạn của BE (body JSON 1MB, csvText ≤ 900 000 ký tự). */
export const MAX_FEEDBACK_CSV_CHARS = 900_000;

export async function readFeedbackFile(file: File) {
  if (!/\.(csv|txt)$/i.test(file.name))
    throw new Error('Chỉ nhận file .csv. Nếu tải về dạng Excel, mở bằng Excel rồi lưu lại thành CSV.');
  const decoded = decodeFeedbackBytes(await file.arrayBuffer());
  if (decoded.text.length > MAX_FEEDBACK_CSV_CHARS) throw new Error('File quá lớn (tối đa khoảng 900 000 ký tự).');
  return decoded;
}
