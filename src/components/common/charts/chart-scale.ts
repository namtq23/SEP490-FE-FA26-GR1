/** Thang trục cho biểu đồ SVG tự vẽ (Báo cáo, Việc của tôi, Phân tích markup) — không thư viện ngoài. */

export function niceMax(value: number, minimum = 1): number {
  const v = Math.max(value, minimum);
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

/** `count` + 1 vạch đều từ 0 tới `max`. */
export function ticks(max: number, count = 4): number[] {
  return Array.from({ length: count + 1 }, (_, i) => (max / count) * i);
}

/** Thang phần trăm cho trục phải: bội số 5, đủ chứa giá trị lớn nhất và mục tiêu. */
export function percentMax(values: number[], floor = 20): number {
  const top = Math.max(floor, ...values.map((v) => (Number.isFinite(v) ? v : 0)));
  return Math.ceil((top + 2) / 5) * 5;
}

/** Làm tròn lên mốc "đẹp" (1, 2, 2,5, 5 × 10ⁿ) để trục chia 4 khoảng chẵn. */
export function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const n = value / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}

/**
 * Miền trục % (phải): bao các điểm và ngưỡng, nới 1 điểm mỗi phía; độ rộng là bội của `intervals` để mọi vạch
 * chia là số nguyên (12% chứ không 12,5%) — ngưỡng nguyên vì thế trùng vạch.
 */
export function percentDomain(values: number[], threshold: number | null, intervals = 4): [number, number] {
  const all = threshold === null ? values : [...values, threshold];
  if (!all.length) return [0, 20];
  const lo = Math.max(0, Math.floor(Math.min(...all)) - 1);
  const hi = Math.ceil(Math.max(...all)) + 1;
  return [lo, lo + Math.max(1, Math.ceil((hi - lo) / intervals)) * intervals];
}

/** Nhãn trục tiền gọn: 0 · 50k · 150k (chỉ dùng ở trục biểu đồ, không dùng trong bảng). */
export function axisMoney(value: number): string {
  if (value >= 1000) return `${Math.round(value / 100) / 10}k`.replace('.', ',');
  return String(Math.round(value));
}

/** Cao một dòng nhãn ngưỡng (caption 11–12px). */
export const THRESHOLD_LINE_HEIGHT = 12;

/**
 * Nhãn ngưỡng/mục tiêu đặt ở lề phải, NGOÀI vùng vẽ, ngang đầu đường nét đứt — không bao giờ đè lên cột,
 * điểm hay đường dữ liệu. Nhiều dòng thì xếp lên trên; dòng cuối cùng hàng với đường. Trả về baseline dòng
 * cuối (đã đẩy xuống nếu sát mép trên) và dải dọc nhãn chiếm.
 */
export function thresholdLabelLayout(
  lineY: number,
  lines: number,
  plotTop: number,
): { baseline: number; band: [number, number] } {
  const above = (lines - 1) * THRESHOLD_LINE_HEIGHT;
  const y = Math.max(lineY, plotTop + above);
  return { baseline: y + 4, band: [y - 6 - above, y + 6] };
}

/** Nhãn trục phải ở `tickY` có chạm dải nhãn ngưỡng không (để ẩn nhãn trục đó). */
export function overlapsBand(tickY: number, band: [number, number]): boolean {
  return tickY + 6 >= band[0] && tickY - 6 <= band[1];
}
