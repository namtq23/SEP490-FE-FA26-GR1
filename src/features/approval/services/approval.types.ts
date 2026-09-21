import type { Id, Paginated, ListQuery } from '@/types/common';

export type ApprovalStatus = 'pending' | 'approved' | 'returned' | 'draft';

export type StarRating = 3 | 4 | 5;
export type FiveStarClass = 'international' | 'local' | 'near-threshold';

export interface PriceApprovalSummary extends Record<string, unknown> {
  id: Id;
  sheetCode: string;
  hotelId: Id;
  hotelName: string;
  star: StarRating;
  fiveStarClass?: FiveStarClass;
  area: string;
  seasonId: Id;
  seasonName: string;
  seasonType: 'peak' | 'off-peak';
  seasonYear: number;
  submittedBy: {
    id: Id;
    name: string;
    role: string;
  };
  submittedAt: string;
  status: ApprovalStatus;
  reviewedBy?: {
    id: Id;
    name: string;
  };
  reviewedAt?: string;
  totalRooms: number;
  offerCount: number;
  sourcePdfUrl?: string;
  sourcePdfName?: string;
  note?: string;
}

export interface RoomType {
  id: Id;
  name: string;
  capacity: number;
  description?: string;
}

export interface MarketSegment {
  id: Id;
  name: string;
  code: string;
  countries: string[];
}

export interface PriceCell {
  roomTypeId: Id;
  segmentId: Id;
  commonPrice: number; // Giá quy tắc chung (VND)
  offerPrice?: number; // Giá offer riêng (nếu có)
  surcharge?: number; // Phụ thu cuối tuần / lễ
  note?: string; // Ghi chú của Staff
  hasConflict?: boolean; // Cảnh báo chênh lệch bất thường
}

export interface ApprovalHistoryItem {
  id: Id;
  action: 'submitted' | 'approved' | 'returned' | 'updated';
  actorName: string;
  actorRole: string;
  timestamp: string;
  comment?: string;
  effectiveRange?: string;
}

export interface PriceApprovalDetail extends PriceApprovalSummary {
  hotelAddress: string;
  hotelContact: string;
  hotelPhone: string;
  roomTypes: RoomType[];
  segments: MarketSegment[];
  cells: PriceCell[];
  history: ApprovalHistoryItem[];
}

export interface ApprovalQueueQuery extends ListQuery {
  status?: ApprovalStatus | 'all';
}

export interface ApprovePriceInput {
  sheetId: Id;
  note?: string;
  effectiveFrom: string;
  effectiveTo: string;
}

export interface ReturnPriceInput {
  sheetId: Id;
  reason: string;
  category: 'price_mismatch' | 'missing_surcharge' | 'wrong_segment' | 'other';
}

export interface ApprovalService {
  getQueue(query?: ApprovalQueueQuery): Promise<Paginated<PriceApprovalSummary>>;
  getDetail(id: Id): Promise<PriceApprovalDetail>;
  approve(input: ApprovePriceInput): Promise<PriceApprovalDetail>;
  returnSheet(input: ReturnPriceInput): Promise<PriceApprovalDetail>;
}
