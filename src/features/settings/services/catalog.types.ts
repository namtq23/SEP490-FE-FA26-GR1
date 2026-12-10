import type { Id, ISODate } from '@/types/common';

/** Danh mục nền (CAP-17): mùa, phân khúc thị trường, hạng sao, khu vực. */

export type SeasonType = 'peak' | 'off_peak' | 'shoulder' | 'holiday';

export interface Season {
  id: Id;
  code: string;
  name: string;
  type: SeasonType;
  startDate: ISODate;
  endDate: ISODate;
  /** Số lớn hơn thắng khi hai mùa chồng ngày. */
  priority: number;
  /** % phụ thu mặc định của mùa (vd +20 cho lễ). */
  defaultSurchargePct: number;
  /**
   * "Tắt mùa thay vì xoá": không chọn được cho bảng giá mới; bảng giá hiện có giữ nguyên.
   * Bỏ trống = đang dùng.
   */
  disabled?: boolean;
}

/** Mã phân khúc thống nhất: EAST_ASIA · EU_US · SEA_DOM · INDIA_ME (mở rộng được). */
export type SegmentCode = string;

export interface MarketSegment {
  id: Id;
  code: SegmentCode;
  name: string;
  /** Mã quốc gia ISO-3166 alpha-2. */
  countries: string[];
  markupMinPct: number;
  markupMaxPct: number;
  /** BE chưa đặt markup tối thiểu (markupMinPct khi đó là 0 chỉ để hiển thị, không phải mức đã chốt). */
  markupMinUnset?: true;
  /** Quy tắc phụ thu riêng của phân khúc (mô tả). */
  surchargeNote?: string;
  sortOrder: number;
  /** Tắt phân khúc: không chọn được cho báo giá/bảng giá mới. Bỏ trống = đang dùng. */
  disabled?: boolean;
}

/** Hạng tương đương để so sánh khách sạn cùng hạng (5★ chia quốc tế / local / gần ngưỡng). */
export type EquivalentTier = 'standard' | 'international' | 'local' | 'near_threshold';

export interface StarTier {
  id: Id;
  code: string;
  name: string;
  stars: 3 | 4 | 5;
  equivalentTier: EquivalentTier;
  sortOrder: number;
}

/**
 * Loại hợp đồng là danh mục cấu hình được (Cấu hình › Loại hợp đồng) chứ không phải enum cứng:
 * bộ phận Lưu trú tự thêm loại mới mà không cần sửa code. `id`/`code` lấy từ BE.
 */
export interface ContractKindItem {
  id: Id;
  /** Mã loại dùng ở HĐ và phụ lục, vd `PRINCIPLE`, `OFFER`. */
  code: string;
  name: string;
  /** Gợi ý hiện ngay trong ô chọn loại HĐ — người nhập không phải tra tài liệu. */
  description?: string;
  /** Loại dùng cho phụ lục (gắn vào HĐ chính) chứ không phải HĐ độc lập. */
  isAddendum: boolean;
  sortOrder: number;
  /** Khoá loại: HĐ cũ giữ nguyên, form nhập mới không chọn được nữa. Bỏ trống = đang dùng. */
  disabled?: boolean;
  /** Số HĐ/phụ lục đang dùng loại này — chặn xoá. */
  usageCount?: number;
}

export interface Region {
  id: Id;
  code: string;
  name: string;
}

/** Vùng miền cho dịch vụ vận chuyển (Miền Bắc / Trung / Nam) — danh mục ở BE. */
export type VehicleRegion = Region;

export type SeasonInput = Omit<Season, 'id'>;
export type MarketSegmentInput = Omit<MarketSegment, 'id'>;
export type StarTierInput = Omit<StarTier, 'id'>;
export type ContractKindInput = Pick<ContractKindItem, 'code' | 'name' | 'description' | 'isAddendum'>;

export const EQUIVALENT_TIER_LABELS: Record<EquivalentTier, string> = {
  standard: 'Tiêu chuẩn',
  international: '5★ quốc tế',
  local: '5★ local',
  near_threshold: '5★ gần ngưỡng',
};
