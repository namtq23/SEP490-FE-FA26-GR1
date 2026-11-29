export interface Partner {
  id: number;
  code: string;
  name: string;
  country: string | null;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  /** Sale phụ trách mã khách (BE 0055); null = chưa phân công. */
  owner: { id: number; fullName: string } | null;
  quotationCount: number;
  requestCount: number;
  restrictionCount: number;
}
export type PartnerInput = Pick<Partner, 'code' | 'name' | 'country' | 'contactName' | 'email' | 'phone'>;
export interface PartnerQuery {
  search?: string;
  country?: string;
  /** Lọc theo sale phụ trách (chỉ người xem tất cả): `me`, `unassigned` hoặc id. Sale luôn chỉ thấy mã của mình. */
  owner?: string;
  page?: number;
  pageSize?: number;
}
export interface PartnerPage {
  data: Partner[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}
/** Sale có thể nhận phụ trách (GET /partners/owner/candidates). */
export interface OwnerCandidate {
  id: number;
  employeeCode: string;
  fullName: string;
  partnerCount: number;
}
type UserRef = { id: number; fullName: string } | null;
/** Một lần gán / chuyển sale phụ trách; `fromUser` null = gán lần đầu. */
export interface OwnerHistoryEvent {
  id: number;
  fromUser: UserRef;
  toUser: UserRef;
  reason: string | null;
  actor: UserRef;
  createdAt: string;
}
export interface AssignOwnerInput {
  userId: number;
  reason: string | null;
}
export interface BulkTransferInput {
  fromUserId: number;
  toUserId: number;
  reason: string;
}
export interface PartnersService {
  list: (query?: PartnerQuery) => Promise<PartnerPage>;
  get: (id: number) => Promise<Partner>;
  create: (input: PartnerInput) => Promise<Partner>;
  update: (id: number, input: PartnerInput) => Promise<Partner>;
  remove: (id: number) => Promise<void>;
  /** Gán lần đầu / chuyển sale phụ trách (quyền `partner.assign`). */
  assignOwner: (id: number, input: AssignOwnerInput) => Promise<Partner>;
  ownerHistory: (id: number) => Promise<OwnerHistoryEvent[]>;
  ownerCandidates: () => Promise<OwnerCandidate[]>;
  bulkTransfer: (
    input: BulkTransferInput,
  ) => Promise<{ transferredCount: number; sharedQuotationCount: number }>;
}
export const partnerUsage = (p: Partner) => p.quotationCount + p.requestCount + p.restrictionCount;
