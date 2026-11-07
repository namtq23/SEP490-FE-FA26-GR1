import type { DistributiveOmit, Id } from '@/types/common';

/**
 * Mục dịch vụ — HÀNG của ma trận giá (service-pricing.md). Union theo 5 loại.
 * Tên EN/中文 tuỳ chọn, dùng cho bản in.
 */
interface ServiceItemBase {
  id: Id;
  supplierId: Id;
  /** Mã dùng trong Excel (cột "Mã dịch vụ"). */
  code: string;
  name: string;
  nameEn?: string;
  nameZh?: string;
  active: boolean;
  sortOrder: number;
}

/** Hạng phòng thuộc Hotel. */
export interface HotelRoomType extends ServiceItemBase {
  type: 'hotel';
  /** Run of House — hạng không chỉ định. */
  isRoh: boolean;
  capacity: number;
  areaM2?: number;
  description?: string;
}

export type VehicleSeats = 4 | 7 | 16 | 29 | 45;

/** Tuyến xe. */
export interface VehicleRoute extends ServiceItemBase {
  type: 'vehicle';
  standardKm: number;
  standardHours: number;
  /** Số chỗ của tuyến (mock). API thật: số chỗ thuộc loại xe gắn trên từng giá, không thuộc tuyến. */
  seats: VehicleSeats;
  /** Điểm đi / điểm đến — bắt buộc ở API thật (vehicle_route.origin/destination). */
  origin?: string;
  destination?: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'set';

/** Một món trong suất ăn: tên bắt buộc, ghi chú tuỳ chọn (vd "ít cay", "2 cuốn/khách"). */
export interface MenuItem {
  name: string;
  note?: string;
}

/**
 * Danh sách món của suất ăn — BE lưu JSON trong MỘT cột `menu_package.menu_items`.
 * KHÔNG có giá ở đây: giá/pax theo phân khúc nhập ở ô bảng giá rồi đi qua luồng duyệt.
 */
export interface MenuItems {
  /** Số khách tối thiểu/tối đa của suất; để trống = không giới hạn. */
  minPax?: number | null;
  maxPax?: number | null;
  items: MenuItem[];
}

/** Suất ăn. */
export interface RestaurantMeal extends ServiceItemBase {
  type: 'restaurant';
  mealType: MealType;
  /** Tiêu chuẩn suất (USD). */
  standardUsd: number;
  cuisine: string;
  /** Hỗ trợ ăn kiêng, vd "Chay", "Halal". */
  dietarySupport: string[];
  /** API thật (menu_package): số khách tối thiểu, ghi chú tự do của suất. */
  minimumGuests?: number;
  menuContent?: string;
  /** Danh sách món (JSON một cột ở BE). Giá/pax xem ở bảng giá. */
  menuItems?: MenuItems | null;
}

/** Vé tham quan. */
export interface AttractionTicket extends ServiceItemBase {
  type: 'attraction';
  /** Điểm tham quan, vd "Bà Nà Hills". */
  venue: string;
  ticketType: string;
  /** Giá công bố (VND). */
  publishedPriceVnd: number | null;
  /** API thật (ticket_type): đối tượng khách (ADULT, CHILD…), điều kiện áp dụng. */
  visitorCategory?: string;
  eligibilityConditions?: string;
  /** API thật: giá công bố đang hiệu lực từ bảng giá (chỉ đọc). */
  publishedPrice?: { netPrice: number; currencyCode: string };
}

export type VisaKind = 'group' | 'evisa' | 'approval_letter';

/** Dịch vụ visa. */
export interface VisaService extends ServiceItemBase {
  type: 'visa';
  visaKind: VisaKind;
  /** Quốc gia áp dụng (ISO alpha-2). */
  countries: string[];
  processingDays: number;
  /** API thật (visa_service): loại visa theo danh mục visa_type, nơi làm dịch vụ. */
  visaTypeId?: string;
  visaTypeName?: string;
  serviceLocation?: string;
  /** Sân bay hoặc cửa khẩu làm dịch vụ (SGN, HAN, MONG-CAI…), gói dịch vụ và nội dung quy trình (API thật). */
  airportCode?: string;
  /** Quốc gia chọn từ danh mục khu vực đã cấu hình (country_id). */
  countryId?: string;
  countryName?: string;
  serviceTier?: VisaServiceTier;
  processNotes?: string;
}

export type VisaServiceTier = 'STANDARD' | 'FAST_TRACK' | 'VIP';
export const VISA_SERVICE_TIER_LABELS: Record<VisaServiceTier, string> = {
  STANDARD: 'Thông thường',
  FAST_TRACK: 'Fast Track',
  VIP: 'VIP',
};

export type ServiceItem = HotelRoomType | VehicleRoute | RestaurantMeal | AttractionTicket | VisaService;

export type ServiceItemInput = DistributiveOmit<ServiceItem, 'id'>;

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Ăn sáng',
  lunch: 'Ăn trưa',
  dinner: 'Ăn tối',
  set: 'Set menu',
};

export const VISA_KIND_LABELS: Record<VisaKind, string> = {
  group: 'Visa đoàn',
  evisa: 'E-visa',
  approval_letter: 'Công văn nhập cảnh',
};
