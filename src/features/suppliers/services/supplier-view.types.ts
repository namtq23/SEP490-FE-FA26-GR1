import type { Currency, Id, ISODate, ISODateTime } from '@/types/common';
import type { PriceSheetStatus } from '@/features/price-sheets/services/price-sheet.types';
import type { SurveyVerdict } from '@/features/surveys/services/survey.types';
import type { ContractStatus, PriceContract } from './contract.types';
import type { ServiceItem } from './service-item.types';
import type { Supplier } from './supplier.types';

/** HĐ kèm trạng thái tính theo ngày hôm nay. */
export interface ContractView extends PriceContract {
  status: ContractStatus;
  daysLeft: number;
}

/** Dòng danh sách NCC: "1 HĐ Hiệu lực · 1 bảng Chờ duyệt". */
export interface SupplierSummary {
  supplier: Supplier;
  regionName: string;
  starTierName?: string;
  /** Hạng / quy mô hiển thị ở danh sách: "5★ quốc tế", "16/29/45 chỗ", "suất 8–25 US$"… */
  scale: string;
  /** HĐ hiện hành tiêu biểu (Hiệu lực/Sắp hết hạn > Đang đàm phán > Hết hạn). */
  currentContract: ContractView | null;
  contractCounts: Partial<Record<ContractStatus, number>>;
  sheetCounts: Partial<Record<PriceSheetStatus, number>>;
  serviceCount: number;
  latestSurvey: { id: Id; date: ISODate; score: number | null; verdict: SurveyVerdict | null } | null;
  /** Lần cập nhật gần nhất của NCC, HĐ hoặc bảng giá của nó. */
  lastActivityAt: ISODateTime;
}

/** Giá NET tham khảo trên tab Tổng quan (phân khúc đầu tiên, mùa đang/sắp áp dụng). */
export interface ProfileNetPrices {
  seasonName: string;
  segmentName: string;
  currency: Currency;
  byItem: Record<Id, number>;
}

/** Hồ sơ NCC 360°. Bảng giá và khảo sát lấy qua service của feature tương ứng. */
export interface SupplierProfile extends SupplierSummary {
  items: ServiceItem[];
  contracts: ContractView[];
  createdByName: string;
  /** Mục dịch vụ → tên mùa có giá trong bảng giá còn dùng (cột "Trong bảng giá"). */
  itemSeasons: Record<Id, string[]>;
  netPrices: ProfileNetPrices | null;
  /** Ngoại lệ giá NCC đang áp dụng hôm nay (tên). */
  activeExceptions: string[];
  /**
   * NCC ăn uống: nhà hàng (bản ghi `restaurant` của BE) — tên và địa chỉ của chính nhà hàng, có thể
   * khác địa chỉ pháp lý của NCC. FE coi một NCC ăn uống = nhà hàng đầu tiên (xem dining.api.ts).
   */
  restaurant?: { name: string; address: string | null; cuisineType: string | null };
}
