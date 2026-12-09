export const SERVICE_CATEGORIES = {
  ACCOMMODATION: 'Lưu trú',
  TRANSPORT: 'Xe / vận chuyển',
  VISA: 'Visa',
  DINING: 'Nhà hàng / bữa ăn',
  ATTRACTION: 'Cảnh điểm',
} as const;
export type ServiceCategory = keyof typeof SERVICE_CATEGORIES;

/**
 * UC-D09: visa không còn chọn khi tạo tour hay báo giá — xử lý ở bước đoàn khách sau khi chốt.
 * Dòng visa cũ vẫn hiện (chỉ đọc) nên nhãn VISA giữ trong SERVICE_CATEGORIES.
 */
export const PICKABLE_SERVICE_CATEGORIES = Object.fromEntries(
  Object.entries(SERVICE_CATEGORIES).filter(([key]) => key !== 'VISA'),
) as Record<Exclude<ServiceCategory, 'VISA'>, string>;
export const isVisaCategory = (category: string | null | undefined) => category === 'VISA';
export const VISA_MOVED_HINT = 'Visa xử lý ở bước đoàn khách';
/** Loại dịch vụ (kiểu FE) thêm được vào báo giá — bỏ visa (UC-D09). */
export const QUOTE_SERVICE_TYPES = (['hotel', 'vehicle', 'restaurant', 'attraction'] as const).slice();
export interface TourItemInput {
  resource?: { category: ServiceCategory; id: number; vehicleTypeId?: number };
  id?: number;
  description: string;
  serviceCategory: ServiceCategory | null;
  quantity: number | null;
  unit: string | null;
  /** Bữa dịch vụ đảm nhận (B sáng · L trưa · D tối); bỏ qua = giữ nguyên (UC-T03). */
  meals?: ('B' | 'L' | 'D')[];
}
export interface TourItem extends TourItemInput {
  id: number;
  meals: ('B' | 'L' | 'D')[];
  itemOrder: number;
  roomTypeId: number | null;
  vehicleRouteId: number | null;
  vehicleTypeId: number | null;
  visaServiceId: number | null;
  menuPackageId: number | null;
  ticketTypeId: number | null;
  servicePriceId: number | null;
}
export interface TourDay {
  id: number;
  dayNumber: number;
  title: string | null;
  description: string | null;
  /** Khu vực (tỉnh/thành) của ngày; null = chưa chọn. */
  administrativeAreaId: number | null;
  administrativeAreaIds?: number[];
  areaNames?: string[];
  areaName: string | null;
  /** Số đêm nghỉ lại cuối ngày (0 = không nghỉ đêm). */
  nights: number;
  items: TourItem[];
}
export interface Tour {
  id: number;
  /** TM-0131 (TM = Tour Mẫu); bản sao TM-0131-BS1 (BS = Bản Sao). */
  code: string;
  name: string;
  description: string | null;
  durationDays: number;
  /** DRAFT = tour riêng (chỉ người tạo thấy), ACTIVE = dùng chung cho cả phòng, ARCHIVED. */
  status: string;
  createdBy: number;
  /** Họ tên người tạo — tour mẫu dùng chung nên cần biết của ai. */
  createdByName: string;
  tourRequestId: number | null;
}
export interface TourDetail extends Tour {
  days: TourDay[];
}
export interface TourPage {
  data: (Tour & { plannedDayCount: number })[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}
export interface TourQuery {
  page: number;
  pageSize: number;
  search?: string;
  durationDays?: number;
  minDays?: number;
  maxDays?: number;
  /** `me` hoặc id người tạo. */
  createdBy?: string;
  status?: 'DRAFT' | 'ACTIVE';
}
export interface TourCreator {
  id: number;
  name: string;
  tourCount: number;
}
export interface CreateTourInput {
  name: string;
  description?: string | null;
  durationDays: number;
  dayTitles: string[];
  /** Yêu cầu tour đối tác sinh ra tour này (UC-T02). */
  tourRequestId?: number | null;
}
export interface TourDayInput {
  title: string;
  description: string | null;
  /** Bỏ qua = giữ nguyên; null = xoá khu vực. */
  administrativeAreaId?: number | null;
  administrativeAreaIds?: number[];
  nights?: number;
  items: TourItemInput[];
}
export interface ToursService {
  list(query: TourQuery): Promise<TourPage>;
  /** Người đã tạo tour mẫu, cho bộ lọc Người tạo. */
  creators(): Promise<TourCreator[]>;
  get(id: string): Promise<TourDetail>;
  create(input: CreateTourInput): Promise<TourDetail>;
  fromRequest(requestId: number): Promise<TourDetail>;
  update(
    id: string,
    input: Pick<CreateTourInput, 'name' | 'durationDays' | 'description'>,
  ): Promise<TourDetail>;
  /** Đổi thứ tự ngày: order[i] = số ngày cũ đứng ở vị trí i+1; nội dung ngày giữ nguyên. */
  reorderDays(id: string, order: number[]): Promise<TourDetail>;
  /** Xoá ngày `dayNumber` (kèm dịch vụ); các ngày sau dồn lên một. */
  removeDay(id: string, dayNumber: number): Promise<TourDetail>;
  /** Chèn ngày trống vào vị trí `at`; các ngày sau lùi xuống một. */
  insertDay(id: string, at: number): Promise<TourDetail>;
  /** Riêng ↔ dùng chung (chỉ người tạo; chia sẻ cần mỗi ngày có tiêu đề + dịch vụ). */
  setStatus(id: string, status: 'DRAFT' | 'ACTIVE'): Promise<TourDetail>;
  saveDay(id: string, dayNumber: number, input: TourDayInput): Promise<TourDetail>;
  /** Bản sao (tour riêng) gồm ngày + dịch vụ; tên mặc định "<tên> – Bản sao n", mã <gốc>-BSn. */
  duplicate(id: string, name?: string): Promise<TourDetail>;
  /** Chỉ người tạo; 409 nếu tour đã dùng tạo báo giá. */
  remove(id: string): Promise<void>;
}
