/**
 * Kích thước cột ma trận giá — khớp lớp Tailwind trong PriceMatrix/MatrixRowHeader (`w-48`, `min-w-36`).
 * Đổi một bên thì đổi cả bên kia. Mỗi phân khúc có 2 cột con (GC | Offer), nên cột con hẹp hơn
 * cột phân khúc gộp trước đây: chỉ còn một con số mỗi ô thay vì NET + dòng "GC … · −7,5%".
 */
export const MATRIX_ROW_HEADER_PX = 192;
/** Dưới mức này lưới cuộn ngang (cột tên hàng dính trái). */
export const MATRIX_MIN_COL_PX = 144;
/** Đủ cho số tiền VND, cờ lệch và hai dòng thông tin phụ (đệm 8px mỗi bên). */
export const MATRIX_COMFORT_COL_PX = 144;
/** Số cột con mỗi phân khúc: GC và Offer. */
export const MATRIX_COLS_PER_SEGMENT = 2;

/** Bề rộng ma trận để mọi cột con (GC | Offer của từng phân khúc) đọc thoải mái (gồm 2px viền). */
export function matrixComfortWidth(segmentCount: number): number {
  return MATRIX_ROW_HEADER_PX + segmentCount * MATRIX_COLS_PER_SEGMENT * MATRIX_COMFORT_COL_PX + 2;
}
