/** Trạng thái kiểm tra một URL tài liệu còn mở được không. */
export type FileAvailability = 'checking' | 'available' | 'missing' | 'unknown';

/**
 * URL cần kiểm tra trước khi nhúng: file trên kho ngoài (Cloudinary…) có thể bị xoá, lúc đó
 * nhúng thẳng sẽ hiện JSON lỗi 404 của nhà cung cấp. `blob:`/`data:` là bản xem trước cục bộ,
 * luôn mở được nên bỏ qua.
 */
export const shouldProbe = (url?: string) => !!url && /^https?:\/\//i.test(url);

/**
 * Suy ra trạng thái từ mã HTTP. 404/410 là file đã bị xoá; 401/403 là mất quyền đọc — cả hai
 * đều không nhúng được nên báo "không còn truy cập được". Các mã khác coi như chưa kết luận,
 * vẫn thử nhúng để không chặn nhầm file còn tốt.
 */
export function availabilityFromStatus(status: number): FileAvailability {
  if (status >= 200 && status < 400) return 'available';
  if (status === 404 || status === 410 || status === 401 || status === 403) return 'missing';
  return 'unknown';
}
