/**
 * Quy tắc giá dịch vụ Xe chọn đúng một vùng miền (Miền Bắc / Trung / Nam).
 * Danh mục vùng miền lấy từ BE `GET /catalog/vehicle-regions` (id 101–103).
 */
export const VEHICLE_REGION_MESSAGE = 'Chọn đúng một vùng miền: Miền Bắc, Miền Trung hoặc Miền Nam';

/** Phạm vi vùng miền của quy tắc xe chỉ hợp lệ khi có đúng một giá trị. */
export function singleVehicleRegion(ids: readonly string[] | null | undefined): boolean {
  return ids?.length === 1;
}
