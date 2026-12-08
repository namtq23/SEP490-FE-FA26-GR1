/** Bước xử lý hiển thị lần lượt trong lúc chờ BE (spec §16; BE không trả tiến trình nên đổi theo thời gian). */
export const DRAFT_STEPS = ['Đọc yêu cầu…', 'Chọn dịch vụ…', 'Kiểm tra lịch trình…', 'Tính giá…'];
/** 409 của BE có dạng { details: { conflicts: [...] } }; bản cũ có thể là mảng trực tiếp. */
export function conflictList(details: unknown): unknown[] {
  if (Array.isArray(details)) return details;
  if (typeof details === 'object' && details !== null && 'conflicts' in details) {
    const c = (details as { conflicts: unknown }).conflicts;
    return Array.isArray(c) ? c : [];
  }
  return [];
}
