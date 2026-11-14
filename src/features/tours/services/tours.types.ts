export const SERVICE_CATEGORIES = {
  ACCOMMODATION: 'Lưu trú',
  TRANSPORT: 'Xe / vận chuyển',
  VISA: 'Visa',
  DINING: 'Nhà hàng / bữa ăn',
  ATTRACTION: 'Cảnh điểm',
} as const;
export type ServiceCategory = keyof typeof SERVICE_CATEGORIES;
export interface TourItemInput {
  resource?: { category: ServiceCategory; id: number; vehicleTypeId?: number };
  id?: number;
  description: string;
  serviceCategory: ServiceCategory | null;
  quantity: number | null;
  unit: string | null;
}
export interface TourItem extends TourItemInput {
  id: number;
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
  items: TourItem[];
}
export interface Tour {
  id: number;
  code: string;
  name: string;
  durationDays: number;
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
}
export interface CreateTourInput {
  name: string;
  durationDays: number;
  dayTitles: string[];
}
export interface TourDayInput {
  title: string;
  description: string | null;
  items: TourItemInput[];
}
export interface ToursService {
  list(query: TourQuery): Promise<TourPage>;
  get(id: string): Promise<TourDetail>;
  create(input: CreateTourInput): Promise<TourDetail>;
  update(id: string, input: Pick<CreateTourInput, 'name' | 'durationDays'>): Promise<TourDetail>;
  saveDay(id: string, dayNumber: number, input: TourDayInput): Promise<TourDetail>;
  /** Bản sao gồm ngày + dịch vụ; tên mặc định "<tên> (bản sao)". */
  duplicate(id: string, name?: string): Promise<TourDetail>;
  /** Chỉ người tạo; 409 nếu tour đã dùng tạo báo giá. */
  remove(id: string): Promise<void>;
}
