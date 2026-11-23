export const MAX_DAY_NIGHTS = 60;

/** Đọc ô "số đêm": rỗng = 0; chỉ nhận số nguyên 0–60, ngoài khoảng/lẻ trả null (chưa hợp lệ). */
export function parseNights(value: string): number | null {
  if (!value.trim()) return 0;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= MAX_DAY_NIGHTS ? n : null;
}
