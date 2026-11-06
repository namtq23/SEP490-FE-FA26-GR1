import type { Id, ISODate, ServiceType } from '@/types/common';

/**
 * Dòng mẫu để tính "Ví dụ" trước/sau trong trình sửa quy tắc và màn duyệt quy tắc dùng chung.
 * Lấy từ dòng báo giá gần nhất (snapshot giá) hoặc ô giá Đã duyệt của NCC.
 */
export interface RuleSample {
  key: string;
  supplierId: Id;
  supplierName: string;
  serviceName: string;
  serviceType: ServiceType;
  starTierId?: Id;
  regionId?: Id;
  /** Vùng miền NCC vận chuyển (dòng xe) — quy tắc xe khớp theo vùng này. */
  vehicleRegionId?: Id;
  /** Giá vốn/đv quy USD. */
  unitUsd: number;
  /** Ngày dùng của dòng mẫu (nếu lấy từ báo giá). */
  useDate?: ISODate;
  /** Báo giá chứa dòng mẫu. */
  quoteId?: Id;
  segmentId: Id;
  /** Cỡ đoàn của báo giá mẫu (pax + FOC đoàn). */
  groupSize: number;
  nights: number;
}
