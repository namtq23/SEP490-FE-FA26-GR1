import type { Currency, FocPolicy, Id, ISODate, ServiceType } from '@/types/common';
import type { PriceSheetStatus } from '@/features/price-sheets/services/price-sheet.types';

/** Hiệu lực của một giá tại ngày sử dụng (DESIGN › Ô giá trong Kho giá). */
export type RateValidity = 'valid' | 'upcoming' | 'expired';

/** Một dòng Kho giá: ô của bảng giá Đã duyệt (hoặc Hết hiệu lực), đã nối thông tin NCC/HĐ/mùa. */
export interface RateEntry {
  cellId: Id;
  sheetId: Id;
  sheetVersion: number;
  supplierId: Id;
  supplierName: string;
  serviceItemId: Id;
  serviceCode: string;
  serviceName: string;
  serviceType: ServiceType;
  regionId: Id;
  /** Vùng miền NCC xe (Miền Bắc / Trung / Nam) — quy tắc giá xe khớp theo giá trị này. */
  vehicleRegionId?: Id;
  starTierId?: Id;
  segmentId: Id;
  seasonId: Id;
  contractId: Id;
  contractCode: string;
  contractValidTo: ISODate;
  currency: Currency;
  net: number;
  commonPrice: number | null;
  offerPrice: number | null;
  singleSupplement: number | null;
  focPolicy: FocPolicy | null;
  extraKmPrice: number | null;
  validFrom: ISODate;
  validTo: ISODate;
  /** Tính theo ngày sử dụng của truy vấn (hoặc hôm nay). */
  validity: RateValidity;
  /** Chỉ suất ăn nhà hàng (Kho giá API): bữa · khách tối thiểu · nội dung menu. */
  menu?: { mealType: string | null; minimumGuests: number | null; content: string | null };
}

export interface RateQuery {
  serviceType?: ServiceType;
  regionId?: Id;
  useDate?: ISODate;
  segmentId?: Id;
  /** Mặc định bật: chỉ giá còn hiệu lực tại ngày sử dụng. */
  onlyValid?: boolean;
  supplierId?: Id;
  /** Khu vực (tỉnh/thành) của NCC — báo giá thật lọc theo khu vực của ngày (UC-T04). */
  administrativeAreaId?: Id;
  starTierIds?: Id[];
  search?: string;
}

/** Một phiên bản trong lịch sử phiên bản theo NCC. */
export interface RateVersion {
  sheetId: Id;
  seasonId: Id;
  version: number;
  status: PriceSheetStatus;
  effectiveFrom?: ISODate;
  effectiveTo?: ISODate;
  approvedBy?: Id;
  approvedAt?: string;
  /** Đọc sẵn để hiển thị (Sheet lịch sử phiên bản). */
  seasonName?: string;
  contractCode?: string;
  /** Đợt offer của HĐ nguyên tắc (`PL-02 · v3`) — để so sánh giá giữa các version phụ lục. */
  addendumLabel?: string;
  approvedByName?: string;
  /** Phiên bản này đã bị bản mới hơn cùng HĐ × mùa thay thế (không còn trong Kho giá). */
  superseded?: boolean;
}
