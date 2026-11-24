import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import type {
  FulfilmentStage,
  ManualItemInput,
  OptionCode,
  PaxTier,
  Quotation,
  QuotationDay,
  QuotationFilter,
  QuotationHeaderInput,
  QuotationItem,
  RateChoice,
  RateChoiceQuery,
  RuleDecision,
} from './quotation.types';
import { quotationApi } from './quotation.api';
import { quotationMock } from './quotation.mock';

/** Dòng danh sách báo giá (giá/pax, lãi % tính từ cùng bộ tính). */
export interface QuotationRow {
  versionInfo?: {
    count: number;
    appliedId?: number;
    appliedNumber?: number;
    latestId?: number;
    latestNumber?: number;
    latestStatus?: string;
  };
  quote: Quotation;
  ownerName: string;
  segmentName: string;
  pricePerPaxUsd: number;
  marginPct: number;
}

export type QuotationItemPatch = Partial<
  Pick<
    QuotationItem,
    'dayNo' | 'quantity' | 'rooms' | 'nights' | 'focQty' | 'markupPct' | 'quotedUnitUsd' | 'extraKm' | 'note'
  >
>;

/**
 * Báo giá (CAP-10…13): Nháp → Đã gửi → Đã xác nhận / Huỷ; chỉ Nháp sửa được.
 * "Mở lại chỉnh sửa" tạo Bản sửa n (bản đã gửi giữ chỉ đọc).
 */
export interface QuotationService {
  list(filter?: QuotationFilter): Promise<QuotationRow[]>;
  get(id: Id): Promise<Quotation>;
  /** Bản gốc và các bản sửa cùng mã. */
  revisions(id: Id): Promise<Quotation[]>;
  create(header: QuotationHeaderInput): Promise<Quotation>;
  updateHeader(id: Id, header: Partial<QuotationHeaderInput>): Promise<Quotation>;
  updateItinerary(id: Id, days: QuotationDay[]): Promise<Quotation>;
  /** Thêm dòng từ Kho giá (snapshot). Nhiều KS cùng ngày → mỗi KS một phương án A/B/C. */
  addRateItems(id: Id, dayNo: number, cellIds: Id[]): Promise<Quotation>;
  addManualItem(id: Id, input: ManualItemInput): Promise<Quotation>;
  updateItem(id: Id, itemId: Id, patch: QuotationItemPatch): Promise<Quotation>;
  duplicateItem(id: Id, itemId: Id): Promise<Quotation>;
  removeItem(id: Id, itemId: Id): Promise<Quotation>;
  setSelectedOption(id: Id, code: OptionCode): Promise<Quotation>;
  /** Lựa chọn thay thế trong Kho giá (cùng loại, phân khúc, còn hiệu lực ngày dùng) kèm số chỗ xe. */
  rateChoices(query: RateChoiceQuery): Promise<RateChoice[]>;
  /** Xe cùng NCC + cùng tuyến theo từng dòng xe (đổi loại ghế theo bậc pax). */
  vehicleChoices(id: Id): Promise<Record<Id, RateChoice[]>>;
  /** "Đổi": thay ô giá của dòng (snapshot mới, giá bán theo markup). */
  replaceItem(id: Id, itemId: Id, cellId: Id): Promise<Quotation>;
  /** "Thêm làm phương án": thêm lựa chọn vào phương án B/C (hoặc phương án mới) ở cùng nhóm với dòng. */
  addOptionVariant(
    id: Id,
    itemId: Id,
    cellId: Id,
    target: OptionCode | 'new',
    name?: string,
  ): Promise<Quotation>;
  createOption(id: Id, name?: string): Promise<Quotation>;
  renameOption(id: Id, code: OptionCode, name: string): Promise<Quotation>;
  /** Xoá phương án B/C và các dòng riêng của nó. */
  removeOption(id: Id, code: OptionCode): Promise<Quotation>;
  /** Bậc số khách + chính sách FOC đoàn (1 / n khách trả tiền). */
  setPaxTiers(id: Id, tiers: PaxTier[], focPerPaying: number): Promise<Quotation>;
  /** Bỏ áp / áp lại một quy tắc trên một dòng (bỏ áp cần lý do). */
  setRuleDecision(id: Id, decision: Omit<RuleDecision, 'by' | 'at'>): Promise<Quotation>;
  /** "Ghi nhận đã gửi" — qua kiểm tra chặn; lý do là ghi chú kèm theo. */
  markSent(id: Id, reason?: string): Promise<Quotation>;
  /** "Đối tác đang xem xét" — chỉ từ bản Đã gửi; lý do giải thích vì sao chưa chốt. */
  markUnderReview(id: Id, reason: string): Promise<Quotation>;
  /** "Mở lại chỉnh sửa" → Bản sửa n (Nháp). */
  reopen(id: Id): Promise<Quotation>;
  confirm(id: Id, reason?: string): Promise<Quotation>;
  cancel(id: Id, reason: string): Promise<Quotation>;
  /** UC-D01: đổi bước vận hành sau xác nhận, hoặc mở lại bản Hoàn tất (lý do bắt buộc khi đến/mở lại Hoàn tất). */
  advanceStage(id: Id, to: FulfilmentStage, reason?: string): Promise<Quotation>;
  /** Nhân bản → báo giá Nháp mới, mã mới, giữ snapshot. */
  duplicate(id: Id): Promise<Quotation>;
  /** Gợi ý đối tác từ báo giá trước. */
  partnerSuggestions(): Promise<string[]>;
}

export const quotationService: QuotationService = USE_MOCK ? quotationMock : quotationApi;
