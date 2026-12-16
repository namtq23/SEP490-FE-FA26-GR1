export interface Partner {
  id: number;
  code: string;
  name: string;
  country: string | null;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  quotationCount: number;
  requestCount: number;
  restrictionCount: number;
}
export type PartnerInput = Pick<Partner, 'code' | 'name' | 'country' | 'contactName' | 'email' | 'phone'>;
export interface PartnerQuery {
  search?: string;
  country?: string;
  /** Phân khúc thị trường: BE lọc đối tác có quốc gia thuộc danh sách nước của phân khúc. */
  marketSegmentId?: number;
  page?: number;
  pageSize?: number;
}
export interface PartnerPage {
  data: Partner[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}
export interface PartnersService {
  list: (query?: PartnerQuery) => Promise<PartnerPage>;
  get: (id: number) => Promise<Partner>;
  create: (input: PartnerInput) => Promise<Partner>;
  update: (id: number, input: PartnerInput) => Promise<Partner>;
  remove: (id: number) => Promise<void>;
}
export const partnerUsage = (p: Partner) => p.quotationCount + p.requestCount + p.restrictionCount;
