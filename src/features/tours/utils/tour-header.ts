export const MIN_DAYS = 1;
export const MAX_DAYS = 60;

/** Chọn nhanh thời lượng hay gặp: nhãn kiểu "3N2Đ" (ngày / đêm). */
export const DAY_PRESETS = [2, 3, 4, 5, 7];
export const nightsLabel = (days: number) => `${days}N${Math.max(days - 1, 0)}Đ`;

export interface TourHeaderErrors {
  name?: string;
  days?: string;
  description?: string;
}

/**
 * Kiểm tra form tạo / sửa tour trước khi gửi (khớp giới hạn BE: tên 1–255, mô tả ≤ 2000, 1–60 ngày).
 * `daysText` là chữ người dùng gõ, để báo đúng lỗi "chưa nhập" khác "không phải số nguyên".
 */
export function validateTourHeader(input: { name: string; daysText: string; description: string }) {
  const errors: TourHeaderErrors = {};
  const name = input.name.trim();
  if (!name) errors.name = 'Nhập tên chương trình.';
  else if (name.length > 255) errors.name = 'Tên chương trình tối đa 255 ký tự.';
  if (input.description.trim().length > 2000) errors.description = 'Mô tả tối đa 2000 ký tự.';
  const text = input.daysText.trim();
  const days = Number(text);
  if (!text) errors.days = 'Nhập số ngày.';
  else if (!Number.isInteger(days)) errors.days = 'Số ngày phải là số nguyên.';
  else if (days < MIN_DAYS) errors.days = `Tối thiểu ${MIN_DAYS} ngày.`;
  else if (days > MAX_DAYS) errors.days = `Tối đa ${MAX_DAYS} ngày.`;
  return errors;
}
