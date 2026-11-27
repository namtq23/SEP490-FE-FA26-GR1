import type { Currency, FocPolicy, Id, ISODate, ISODateTime, ServiceType } from '@/types/common';
import type { BackendQuotationDetail } from './quotation-detail.api';

/**
 * Nháp → Đã gửi → Đang xem xét → Đã xác nhận / Huỷ (state-machines.md).
 * Báo giá không có bước duyệt nội bộ; "Đang xem xét" là đối tác đã nhận và đang cân nhắc.
 * Bỏ qua được: Đã gửi → Đã xác nhận khi đối tác trả lời ngay.
 */
export type QuotationStatus = 'draft' | 'sent' | 'under_review' | 'confirmed' | 'cancelled';

/**
 * Trạng thái đoàn (vòng đời vận hành tách khỏi báo giá). Đoàn tự tạo khi khách xác nhận báo giá
 * và luôn gắn bản đang áp dụng; báo giá chỉ hiển thị để dẫn sang trang đoàn.
 */
export type GroupStatus = 'PREPARING' | 'RUNNING' | 'AWAITING_FEEDBACK' | 'DONE' | 'CANCELLED';

/** Nguồn giá của dòng: Kho giá (đã duyệt) hoặc nhập tay rủi ro. */
export type PriceSource = 'repository' | 'estimate' | 'pending_supplier';

/** Phương án tour A/B/C (CAP-22). A là phương án gốc: dòng không gán phương án thuộc A và dùng chung. */
export type OptionCode = 'A' | 'B' | 'C';
/** Tên cũ (phương án khách sạn) — giữ để code cũ đọc được. */
export type HotelOptionCode = OptionCode;

export type PrintLanguage = 'vi' | 'en' | 'zh';

/** Phương án tour ở cấp báo giá, đặt tên được, vd "B · 4★ trung tâm". */
export interface TourOption {
  code: OptionCode;
  name?: string;
}

/** Bậc số khách (CAP-23): tính tại mức khách trả tiền thấp nhất của bậc. */
export interface PaxTier {
  min: number;
  max: number;
}

/** Một ngày trong lịch trình; ngày dùng = ngày khởi hành + (dayNo − 1). */
export interface QuotationDay {
  dayNo: number;
  /** "Hà Nội", "Hạ Long – Đà Nẵng". Rỗng = "Ngày n". */
  title: string;
  /** Khu vực lọc sẵn cho ngăn Kho giá. */
  regionId?: Id;
  note?: string;
  /** Khu vực (tỉnh/thành) của ngày trong báo giá thật (UC-T04). */
  areaId?: number;
  areaName?: string;
  /** Số đêm nghỉ lại cuối ngày; chỉ có với báo giá thật. */
  nights?: number;
}

/** Snapshot giá vốn tại thời điểm thêm dòng — đổi Kho giá không làm đổi báo giá cũ. */
export interface CostSnapshot {
  currency: Currency;
  /** Giá NET theo tiền tệ gốc của ô. */
  net: number;
  singleSupplement: number | null;
  focPolicy: FocPolicy | null;
  extraKmPrice: number | null;
  validFrom?: ISODate;
  validTo?: ISODate;
  contractCode?: string;
  contractValidTo?: ISODate;
  segmentId?: Id;
  seasonId?: Id;
  sheetVersion?: number;
  capturedAt: ISODateTime;
}

export interface QuotationItem {
  /** Real API identifier; presentation may repeat a row across option memberships. */
  apiItemId?: number;
  apiOccurrenceCount?: number;
  /** #175: lựa chọn tương đương (báo giá thật) — hiện "+n tương đương" trên dòng. */
  alternatives?: string[];
  id: Id;
  dayNo: number;
  sortOrder: number;
  serviceType: ServiceType;
  source: PriceSource;
  sourceCellId?: Id;
  sheetId?: Id;
  supplierId?: Id;
  serviceItemId?: Id;
  supplierName: string;
  serviceName: string;
  serviceNameEn?: string;
  serviceNameZh?: string;
  starTierId?: Id;
  regionId?: Id;
  /** Vùng miền NCC xe — quy tắc giá xe khớp theo giá trị này. */
  vehicleRegionId?: Id;
  snapshot: CostSnapshot;
  /** Tổng đơn vị tính (gồm phần FOC): phòng × đêm, suất, vé, chuyến, khách. */
  quantity: number;
  /** Khách sạn: số phòng và số đêm của dòng (quantity = rooms × nights). */
  rooms?: number;
  nights?: number;
  /** Xe: km phát sinh ngoài km chuẩn. */
  extraKm?: number;
  /** null = tính theo chính sách FOC NCC; số = Sale sửa tay. */
  focQty: number | null;
  /** Markup riêng của dòng; null/trống = quy tắc hoặc mức mặc định báo giá. */
  markupPct?: number | null;
  /** null = giá vốn × (1 + markup); số = Sale sửa tay. */
  quotedUnitUsd: number | null;
  /** Phương án của dòng; trống = A (dòng gốc, dùng chung cho phương án không có lựa chọn riêng). */
  option?: OptionCode;
  /**
   * Nhóm lựa chọn thay nhau giữa các phương án. Trống = khách sạn theo đêm (`night-<ngày>`),
   * dịch vụ khác theo chính dòng. Dòng B/C cùng nhóm với dòng A thì thay dòng A trong phương án đó.
   */
  slotId?: Id;
  note?: string;
}

/** Sale bỏ áp một quy tắc trên một dòng (lý do bắt buộc). */
export interface RuleDecision {
  itemId: Id;
  ruleId: Id;
  enabled: boolean;
  reason?: string;
  by?: Id;
  at?: ISODateTime;
}

/** Tổng chốt lúc gửi/xác nhận — báo cáo dùng số này. */
export interface QuotationTotalsSnapshot {
  totalCostUsd: number;
  totalRevenueUsd: number;
  grossMarginUsd: number;
  marginPct: number;
  pricePerPaxUsd: number;
  singleSupplementPerPaxUsd: number;
  capturedAt: ISODateTime;
}

export interface Quotation {
  /** API read view; editable integration must not silently substitute mock data. */
  apiDetail?: BackendQuotationDetail;
  id: Id;
  /** "BG-2026-0142". */
  code: string;
  /** 0 = bản gốc; n = "Bản sửa n". */
  revision: number;
  /** Bản sửa: trỏ về bản đã gửi được giữ để đối chiếu. */
  previousRevisionId?: Id;
  /** Bản đã gửi bị thay bởi bản sửa (chỉ đọc, ẩn khỏi danh sách). */
  supersededById?: Id;
  clonedFromId?: Id;
  partnerName: string;
  partnerCountry?: string;
  tourName: string;
  segmentId: Id;
  departureDate: ISODate;
  days: number;
  nights: number;
  /** Khách trả tiền. */
  pax: number;
  /** FOC đoàn (trưởng đoàn…). */
  groupFoc: number;
  /** VND / USD. */
  exchangeRate: number;
  noShopping: boolean;
  /** FOC NCC chuyển thành giảm giá bán cho khách (mặc định false: giữ làm lãi). */
  supplierFocToCustomer?: boolean;
  markupPct: number;
  status: QuotationStatus;
  /** Phương án tour (A luôn có). Thay `hotelOptions` cũ — xem migrateQuotation. */
  options: TourOption[];
  selectedOption: OptionCode;
  /** Bậc số khách; trống = mặc định 10–14, 15–19, 20–24, 25–29. */
  paxTiers?: PaxTier[];
  /** Chính sách FOC đoàn khi tính bậc: 1 FOC / n khách trả tiền (mặc định 15). */
  focPerPaying?: number;
  itinerary: QuotationDay[];
  items: QuotationItem[];
  ruleDecisions: RuleDecision[];
  ownerId: Id;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  sentAt?: ISODateTime;
  confirmedAt?: ISODateTime;
  cancelledAt?: ISODateTime;
  cancelReason?: string;
  /** Lý do của trạng thái hiện tại (vì sao đang ở trạng thái này). */
  statusReason?: string;
  /** Đoàn của mã báo giá (tạo khi khách xác nhận). */
  groupId?: Id;
  groupStatus?: GroupStatus;
  /** Duyệt trước khi gửi khách (chỉ với Sale cần duyệt). */
  approvalStatus?: QuotationApprovalStatus;
  totalsSnapshot?: QuotationTotalsSnapshot;
}

export type QuotationHeaderInput = Pick<
  Quotation,
  | 'partnerName'
  | 'partnerCountry'
  | 'tourName'
  | 'segmentId'
  | 'departureDate'
  | 'days'
  | 'nights'
  | 'pax'
  | 'groupFoc'
  | 'exchangeRate'
  | 'noShopping'
  | 'markupPct'
>;

export interface QuotationFilter {
  status?: QuotationStatus;
  ownerId?: Id;
  /** Báo giá tôi tạo hoặc được cấp quyền cùng sửa (BE `access=mine`). */
  mine?: boolean;
  search?: string;
  segmentId?: Id;
}

/** Dòng nhập tay (nguồn rủi ro). */
export interface ManualItemInput {
  dayNo: number;
  serviceType: ServiceType;
  source: Exclude<PriceSource, 'repository'>;
  supplierName: string;
  serviceName: string;
  currency: Currency;
  net: number;
  quantity: number;
  hotelOption?: OptionCode;
  /** UC-T03: bữa dịch vụ đảm nhận (B/L/D) — báo giá thật lưu trên dòng lịch trình. */
  meals?: string[];
}

export const PRICE_SOURCE_LABELS: Record<PriceSource, string> = {
  repository: 'Kho giá',
  estimate: 'Ước tính',
  pending_supplier: 'Đang hỏi NCC',
};

/** Ô Kho giá kèm thuộc tính mục dịch vụ — lựa chọn thay thế khi "Đổi" và đổi loại xe theo bậc pax. */
export interface RateChoice {
  cellId: Id;
  sheetId: Id;
  sheetVersion: number;
  supplierId: Id;
  supplierName: string;
  serviceItemId: Id;
  serviceCode: string;
  serviceName: string;
  serviceNameEn?: string;
  serviceNameZh?: string;
  serviceType: ServiceType;
  regionId: Id;
  vehicleRegionId?: Id;
  starTierId?: Id;
  segmentId: Id;
  seasonId: Id;
  contractCode: string;
  contractValidTo: ISODate;
  currency: Currency;
  net: number;
  singleSupplement: number | null;
  focPolicy: FocPolicy | null;
  extraKmPrice: number | null;
  validFrom: ISODate;
  validTo: ISODate;
  validity: 'valid' | 'upcoming' | 'expired';
  /** Xe: số chỗ của tuyến. */
  seats?: number;
}

export interface RateChoiceQuery {
  serviceType: ServiceType;
  useDate: ISODate;
  segmentId: Id;
  regionId?: Id;
  supplierId?: Id;
}

/** NONE chưa gửi duyệt · PENDING chờ Quản lý · APPROVED đã duyệt (gửi khách được) · REJECTED bị trả về. */
export type QuotationApprovalStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
