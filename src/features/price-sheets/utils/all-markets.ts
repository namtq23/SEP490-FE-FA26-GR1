import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceType } from '@/types/common';

/**
 * Bảng giá nhà hàng không chia phân khúc thị trường: một suất ăn (Set 10 US$, Set 15 US$) chỉ có
 * MỘT giá/pax, khác biệt nằm ở chính suất ăn. BE lưu ô đó với `market_segment_id` NULL
 * (migration 0017) — nghĩa "áp mọi thị trường".
 *
 * Ma trận, nháp tự lưu, Excel và diff đều khoá ô theo `serviceItemId:segmentId`, nên thay vì bỏ hẳn
 * chiều cột (phải sửa cả bốn chỗ) ta cho loại này đúng MỘT cột giả có id `ALL_MARKETS_SEGMENT_ID`.
 * Mapper đổi qua lại id giả ↔ NULL khi gọi API.
 */
export const ALL_MARKETS_SEGMENT_ID = 'all';

export const ALL_MARKETS_SEGMENT: MarketSegment = {
  id: ALL_MARKETS_SEGMENT_ID,
  code: 'ALL',
  name: 'Giá/pax — áp mọi thị trường',
  countries: [],
  markupMinPct: 0,
  markupMaxPct: 0,
  sortOrder: 0,
};

/** Loại bảng giá có chiều phân khúc thị trường hay không (xem usesMarketSegments phía BE). */
export const usesMarketSegments = (type: ServiceType) => type !== 'restaurant';

/** Cột phân khúc dùng cho một bảng giá: nhà hàng chỉ một cột giả, còn lại là danh mục thật. */
export const segmentsOfSheet = (type: ServiceType, segments: MarketSegment[]): MarketSegment[] =>
  usesMarketSegments(type) ? segments : [ALL_MARKETS_SEGMENT];
