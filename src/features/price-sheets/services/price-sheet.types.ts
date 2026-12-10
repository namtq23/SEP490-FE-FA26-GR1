import type { Currency, FocPolicy, Id, ISODate, ISODateTime, ServiceType } from '@/types/common';

/**
 * Bảng giá = NCC × HĐ × Mùa (service-pricing.md). Vòng đời (state-machines.md):
 * Nháp → Chờ duyệt (khoá) → Đã duyệt | Bị trả về → … ; Đã duyệt → Hết hiệu lực;
 * sửa bảng Đã duyệt = tạo phiên bản mới (Nháp v+1).
 */
export type PriceSheetStatus = 'draft' | 'pending' | 'approved' | 'returned' | 'expired';

export type ReturnReason = 'wrong_price' | 'missing_surcharge' | 'wrong_segment' | 'other';

export const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  wrong_price: 'Sai giá',
  missing_surcharge: 'Thiếu phụ thu',
  wrong_segment: 'Sai phân khúc',
  other: 'Khác',
};

export interface ReturnInfo {
  reason: ReturnReason;
  note: string;
  flaggedCellIds: Id[];
  by: Id;
  at: ISODateTime;
}

export interface PriceSheet {
  id: Id;
  supplierId: Id;
  contractId: Id;
  /**
   * Phụ lục offer mà bảng giá này thuộc về (BE-PRC-29). Bỏ trống = bảng giá của chính HĐ như trước.
   * HĐ nguyên tắc thì mỗi đợt NCC chào giá là một phụ lục riêng, không phải HĐ mới — nhờ đó cùng một
   * mùa vẫn có nhiều bảng giá của các đợt khác nhau để so sánh.
   */
  addendumId?: Id;
  seasonId: Id;
  serviceType: ServiceType;
  currency: Currency;
  version: number;
  status: PriceSheetStatus;
  /** Phiên bản trước (khi tạo phiên bản mới từ bảng Đã duyệt). */
  previousVersionId?: Id;
  createdBy: Id;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  submittedBy?: Id;
  submittedAt?: ISODateTime;
  approvedBy?: Id;
  approvedAt?: ISODateTime;
  /** Hiệu lực khi duyệt (mặc định HĐ ∩ mùa). */
  effectiveFrom?: ISODate;
  effectiveTo?: ISODate;
  approvalNote?: string;
  returnInfo?: ReturnInfo;
  /** File bảng giá NCC gửi về (PDF/ảnh trên Cloudinary) — mở cạnh ma trận để nhập theo. */
  file?: SheetFile;
}

/** Metadata file đã tải lên, đủ để hiện tên/dung lượng và nhúng xem trước. */
export interface SheetFile {
  name: string;
  sizeBytes: number;
  pages: number;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  url?: string;
}

/**
 * Ô giá: một giá cho (mục dịch vụ × phân khúc) trong một bảng giá.
 * NET = offer ?? giá chung. Ô không có giá chung và offer = "Chưa có giá".
 */
export interface PriceCell {
  id: Id;
  sheetId: Id;
  serviceItemId: Id;
  segmentId: Id;
  currency: Currency;
  commonPrice: number | null;
  offerPrice: number | null;
  /** Khách sạn: phụ thu phòng đơn (cùng tiền tệ). */
  singleSupplement: number | null;
  /** Khách sạn / nhà hàng / vé: FOC NCC, vd 15+1. */
  focPolicy: FocPolicy | null;
  /** Xe: giá mỗi km phát sinh. */
  extraKmPrice: number | null;
  /** Xe: loại xe của giá (chọn ở đầu hàng tuyến) — báo giá và trợ lý AI chọn xe đủ chỗ theo trường này. */
  vehicleTypeId?: number | null;
  note?: string;
}

export type PriceCellPatch = Partial<
  Pick<
    PriceCell,
    | 'commonPrice'
    | 'offerPrice'
    | 'singleSupplement'
    | 'focPolicy'
    | 'extraKmPrice'
    | 'vehicleTypeId'
    | 'note'
  >
> & { serviceItemId: Id; segmentId: Id };

/** Lịch sử thao tác (ActivityLog) của một bảng giá. */
export type ApprovalAction =
  | 'created'
  | 'copied'
  | 'imported'
  | 'edited'
  | 'submitted'
  | 'resubmitted'
  | 'returned'
  | 'approved'
  | 'new_version'
  | 'expired';

export interface ApprovalHistory {
  id: Id;
  sheetId: Id;
  action: ApprovalAction;
  actorId: Id;
  at: ISODateTime;
  note?: string;
  reason?: ReturnReason;
  /** Số ô liên quan (nhập Excel n ô, gửi x/y ô…). */
  cellCount?: number;
  /** Sao chép: mùa nguồn + %. */
  sourceSeasonId?: Id;
  percent?: number;
  effectiveFrom?: ISODate;
  effectiveTo?: ISODate;
}

export interface PriceSheetFilter {
  status?: PriceSheetStatus;
  serviceType?: ServiceType;
  seasonId?: Id;
  supplierId?: Id;
  search?: string;
}

export interface CreatePriceSheetInput {
  file?: SheetFile;
  contractFile?: SheetFile | null;
  supplierId: Id;
  contractId: Id;
  /** Phụ lục offer của HĐ nguyên tắc (nếu bảng giá thuộc một đợt chào giá). */
  addendumId?: Id;
  seasonId: Id;
}
