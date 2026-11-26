import type { BackendQuotationDetail } from '../services/quotation-detail.api';

/**
 * E1-06 (BE 0045): phụ thu phòng đơn có "đã cộng vào tổng" không.
 * - Bản còn soạn: luôn theo quy tắc mới (phụ thu theo dòng lưu trú, cộng vào tổng).
 * - Bản đã gửi: chỉ khi có dòng mang số phòng đơn; bản gửi trước 0045 dùng mức cho một khách ngoài tổng.
 */
export function singleSupplementIncluded(detail: BackendQuotationDetail): boolean {
  return !detail.sentAt || detail.items.some((i) => (i.singleRoomCount ?? 0) > 0);
}
