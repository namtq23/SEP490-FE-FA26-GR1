import type { EvisaProfile } from './guest-profile';
import type { GroupStatus } from './group-status';
export interface Group {
  id: number;
  name: string;
  tourId: number;
  tourName?: string;
  partnerName?: string;
  sellerId: number;
  startDate: string;
  endDate: string;
  isDemo: boolean;
  quotationId: number | null;
  quotationNumber?: string | null;
  versionNumber?: number | null;
  quotationStatus?: string | null;
  /** Vòng đời đoàn (tách khỏi báo giá). */
  status: GroupStatus;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  /** Chỉ có ở danh sách đoàn. */
  guestCount?: number;
  hasFeedback?: boolean;
}
export interface StatusHistoryEntry {
  id: number;
  fromStatus: GroupStatus | null;
  toStatus: GroupStatus;
  reason: string | null;
  /** null = hệ thống tự chuyển theo ngày. */
  actorId: number | null;
  actorName: string | null;
  createdAt: string;
}
export interface Guest {
  profile?: Partial<EvisaProfile>;
  evisaMissingFields?: string[];
  id: number;
  fullName: string;
  nationality: string;
  needsVisa: boolean;
  documentNote: string;
  visaStatus: string;
}
export interface Details {
  transportAssignments?: TransportAssignment[];
  transportSource?: { quotationId: number; quotationNumber: string; versionNumber: number };
  transportLines?: (TransportLine & TransportAssignment)[];
  title: string;
  deadline: string;
  requirements: string;
  rateId: number | null;
  guestIds: number[];
  route: string;
  vehicle: string;
  passengerCount: number;
  unitPrice?: number;
  currencyCode?: string;
  totalAmount?: number;
  rateName?: string;
}
export interface TransportAssignment {
  quotationItemId: number;
  pickupTime: string;
  pickupPoint: string;
  dropoffPoint: string;
  note: string;
}
export interface TransportLine {
  quotationItemId: number;
  name: string;
  quantity: number;
  unit: string;
  occurrenceCount: number;
  dayNumber: number | null;
  dayTitle: string | null;
  serviceDate: string | null;
  routeName: string | null;
  origin: string | null;
  destination: string | null;
  vehicleTypeName: string | null;
  seatCapacity: number | null;
  supplierName: string | null;
}
export interface TransportOptions {
  quotationId: number;
  quotationNumber: string;
  versionNumber: number;
  passengerCount: number;
  lines: TransportLine[];
}
export interface Request {
  id: number;
  kind: 'VISA' | 'TRANSPORT';
  /** null = phiếu mở, ai trong bộ phận Xe–Visa nhận việc trước thì phụ trách. */
  assignedTo: number | null;
  status: string;
  details: Details;
  revision: number;
  customerConfirmed: boolean;
}
export interface QueueRequest extends Request {
  groupId: number;
  groupName: string;
  partnerName: string;
  startDate: string;
  endDate: string;
  quotationNumber: string | null;
  versionNumber: number | null;
}
export interface Message {
  id: number;
  requestId: number;
  authorId: number;
  firstName: string;
  lastName: string;
  body: string;
  eventType: string;
  createdAt: string;
}
export interface Detail extends Group {
  canSell: boolean;
  hasFeedback: boolean;
  statusHistory: StatusHistoryEntry[];
  guests: Guest[];
  requests: Request[];
  messages: Message[];
}
export interface Rate {
  id: number;
  name: string;
  region: string;
  unitPrice: number;
  currencyCode: string;
  validFrom: string;
  validUntil: string | null;
}
export interface Staff {
  id: number;
  firstName: string;
  lastName: string;
  employeeCode: string;
}
export const labels: Record<string, string> = {
  DRAFT: 'Nháp',
  SUBMITTED: 'Đã gửi yêu cầu',
  ACCEPTED: 'Đã nhận việc',
  NEEDS_INFO: 'Cần bổ sung / xác nhận lại',
  PROCESSING: 'Đang xử lý',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã huỷ',
  MISSING: 'Thiếu hồ sơ',
  READY: 'Đủ hồ sơ',
  RESULT_READY: 'Có kết quả',
  DELIVERED: 'Đã bàn giao',
};
