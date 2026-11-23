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
  createdAt: string;
  /** Số tour đã lập từ yêu cầu này; > 0 thì không xoá được. */
  tourCount: number;
  /** Tour mới nhất lập từ yêu cầu (null = chưa lập tour). */
  latestTourId: number | null;
}
export type TourRequestInput = Pick<
  TourRequest,
  'partnerAgentId' | 'requestCode' | 'startDate' | 'adultCount' | 'childCount' | 'requirements'
>;
export interface TourRequestQuery {
  search?: string;
  partnerAgentId?: number;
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
