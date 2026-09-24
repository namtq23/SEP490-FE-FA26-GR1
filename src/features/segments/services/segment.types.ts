import type { Id, Paginated, ListQuery } from '@/types/common';

export type MarketRegion =
  | 'inbound_longhaul'   // Inbound xa (Âu, Mỹ, Úc)
  | 'inbound_shorthaul'  // Inbound gần (Đông Bắc Á, Đông Nam Á)
  | 'domestic'           // Thị trường nội địa
  | 'emerging';          // Thị trường mới nổi (Trung Đông, Ấn Độ...)

export interface Country {
  code: string;       // ISO 2 ký tự: US, FR, JP, KR, VN...
  name: string;       // Tên tiếng Việt: Mỹ, Pháp, Nhật Bản...
  flagEmoji: string;  // Cờ: 🇺🇸, 🇫🇷, 🇯🇵...
}

export interface NationalitySegment extends Record<string, unknown> {
  id: Id;
  code: string;                 // e.g. EU_US, EAST_ASIA, DOMESTIC
  name: string;                 // e.g. Âu — Mỹ, Đông Bắc Á
  internationalName: string;    // e.g. Western Markets (Europe & North America)
  region: MarketRegion;
  countries: Country[];
  description: string;
  badgeColor: string;           // Màu hiển thị tag/badge, e.g. #3182ce, #38a169
  suggestedMarkupMin: number;   // % markup tối thiểu khuyến nghị
  suggestedMarkupMax: number;   // % markup tối đa khuyến nghị
  bookingWindowDaysAvg: number; // Số ngày đặt trước trung bình (lead time)
  activePriceSheetsCount: number; // Số bảng giá phòng đang liên kết
  priority: number;             // Thứ tự ưu tiên hiển thị
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SegmentStats {
  totalSegments: number;
  activeSegments: number;
  totalAssignedCountries: number;
  unassignedPopularCountriesCount: number;
}

export interface SegmentQuery extends ListQuery {
  search?: string;
  region?: MarketRegion | 'all';
  isActive?: boolean | 'all';
}

export interface CreateSegmentInput {
  code: string;
  name: string;
  internationalName: string;
  region: MarketRegion;
  description: string;
  badgeColor: string;
  suggestedMarkupMin: number;
  suggestedMarkupMax: number;
  bookingWindowDaysAvg: number;
  priority?: number;
  countries?: Country[];
}

export interface UpdateSegmentInput extends Partial<CreateSegmentInput> {
  id: Id;
  isActive?: boolean;
}

export interface LinkedServiceItem {
  id: Id;
  serviceType: 'hotel' | 'restaurant' | 'transport' | 'package';
  name: string;
  location: string;
  contractNumber: string;
  appliedSeason: string;
  validPeriod: string;
}

export interface NationalitySegmentService {
  getStats(): Promise<SegmentStats>;
  listSegments(query?: SegmentQuery): Promise<Paginated<NationalitySegment>>;
  getSegmentById(id: Id): Promise<NationalitySegment>;
  createSegment(input: CreateSegmentInput): Promise<NationalitySegment>;
  updateSegment(input: UpdateSegmentInput): Promise<NationalitySegment>;
  toggleSegmentStatus(id: Id): Promise<{ id: Id; isActive: boolean }>;
  deleteSegment(id: Id): Promise<{ success: boolean; message?: string }>;
  assignCountries(segmentId: Id, countries: Country[]): Promise<NationalitySegment>;
  getLinkedServices(segmentId: Id): Promise<LinkedServiceItem[]>;
  getAllAvailableCountries(): Promise<Country[]>;
}
