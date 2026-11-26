import type { BackendQuotationDetail } from '../services/quotation-detail.api';

/**
 * E1-06 (BE 0045): phụ thu phòng đơn có "đã cộng vào tổng" không.
 * - Bản còn soạn: luôn theo quy tắc mới (phụ thu theo dòng lưu trú, cộng vào tổng).
 * - Bản đã gửi: chỉ khi có dòng mang số phòng đơn; bản gửi trước 0045 dùng mức cho một khách ngoài tổng.
 */
export function singleSupplementIncluded(detail: BackendQuotationDetail): boolean {
  return (
    !detail.sentAt ||
    detail.items.some((i) => (i.singleRoomCount ?? 0) > 0 || i.singleSupplementOverride != null)
  );
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Tổng phụ thu phòng đơn (tiền báo giá) của một phương án, cộng từ chính các dòng đã lưu — không phụ thuộc
 * API tính giá (bản in vẫn đúng khi API chậm/lỗi, và mỗi phương án có khách sạn riêng). Báo giá chưa có phương
 * án: mọi dòng đang áp dụng.
 */
export function singleSupplementOfOption(detail: BackendQuotationDetail, code?: string): number {
  const option = code ? detail.options.find((o) => o.code === code) : undefined;
  const members = option ? new Set(option.itemIds) : null;
  return round2(
    detail.items
      .filter((i) => i.isApplied && (members === null || members.has(i.id)))
      .reduce((sum, i) => sum + Number(i.singleSupplementTotal ?? 0), 0),
  );
}
