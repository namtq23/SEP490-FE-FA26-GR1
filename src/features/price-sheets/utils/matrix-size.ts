/**
 * Kích thước cột ma trận giá — khớp lớp Tailwind trong PriceMatrix/MatrixRowHeader (`w-40`, `min-w-32`).
 * Đổi một bên thì đổi cả bên kia.
 */
export const MATRIX_ROW_HEADER_PX = 160;
/** Dưới mức này lưới cuộn ngang (cột tên hàng dính trái). */
export const MATRIX_MIN_COL_PX = 128;
/** Đủ cho NET + cờ lệch và dòng "GC 3.936.000 · −7,5%" không bị cắt (đệm ô 6px mỗi bên). */
export const MATRIX_COMFORT_COL_PX = 144;

/** Bề rộng ma trận để mọi cột phân khúc đọc thoải mái (gồm 2px viền). */
export function matrixComfortWidth(segmentCount: number): number {
  return MATRIX_ROW_HEADER_PX + segmentCount * MATRIX_COMFORT_COL_PX + 2;
}
