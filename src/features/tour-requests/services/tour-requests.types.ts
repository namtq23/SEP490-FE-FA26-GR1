/** Yêu cầu tour đối tác gửi (UC-T02); tour lập từ yêu cầu lưu `tourRequestId`. */
export interface TourRequest {
  id: number;
  partnerAgentId: number;
  partnerCode: string;
  partnerName: string;
  requestCode: string;
  startDate: string | null;
  adultCount: number | null;
  childCount: number | null;
  /** adultCount + childCount — dùng để gợi ý số lượng khi lập tour / báo giá. */
  guestCount: number;
  requirements: string | null;
  /** UC-AI-01 — văn bản đối tác saler dán và kết quả tách đã duyệt (null với yêu cầu nhập tay). */
  sourceText: string | null;
  extraction: Record<string, unknown> | null;
  endDate: string | null;
  nights: number | null;
  guideCount: number | null;
  starTierId: number | null;
  marketSegmentId: number | null;
  budgetPerPerson: number | null;
  budgetCurrency: string | null;
  /** Tỉnh/thành của chuyến, theo thứ tự saler nhập. */
  areaIds: number[];
  areas: { id: number; name: string }[];
  createdAt: string;
  updatedAt: string;
  /** Số tour đã lập từ yêu cầu này; > 0 thì không xoá được. */
  tourCount: number;
  /** Tour mới nhất lập từ yêu cầu (null = chưa lập tour). */
  latestTourId: number | null;
}
export type TourRequestInput = Pick<
  TourRequest,
  'partnerAgentId' | 'startDate' | 'adultCount' | 'childCount' | 'requirements'
> &
  Partial<
    Pick<
      TourRequest,
      | 'sourceText'
      | 'extraction'
      | 'endDate'
      | 'nights'
      | 'guideCount'
      | 'areaIds'
      | 'starTierId'
      | 'marketSegmentId'
      | 'budgetPerPerson'
      | 'budgetCurrency'
    >
  >;
/** Thứ tự danh sách; API mặc định `newest` (mới ghi nhận trước). */
export type TourRequestSort = 'newest' | 'oldest' | 'departure_asc' | 'departure_desc';
export interface TourRequestQuery {
  search?: string;
  partnerAgentId?: number;
  marketSegmentId?: number;
  sort?: TourRequestSort;
  page?: number;
  pageSize?: number;
}
export interface TourRequestPage {
  data: TourRequest[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}
export interface TourRequestsService {
  list: (query?: TourRequestQuery) => Promise<TourRequestPage>;
  get: (id: number) => Promise<TourRequest>;
  create: (input: TourRequestInput) => Promise<TourRequest>;
  update: (id: number, input: Partial<TourRequestInput>) => Promise<TourRequest>;
  remove: (id: number) => Promise<void>;
}
