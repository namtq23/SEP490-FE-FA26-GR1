import type { Id } from '@/types/common';

export type PriceSheetStatus = 'draft' | 'pending' | 'approved' | 'returned';
export type StarRating = 3 | 4 | 5;
export type FiveStarClass = 'international' | 'local' | 'near-threshold';

export interface RoomType {
  id: Id;
  name: string;
  capacity: number; // số khách tiêu chuẩn
  bedType: string;  // King, Twin, Double...
  baseAreaM2?: number;
}

export interface Hotel {
  id: Id;
  name: string;
  partnerName: string;
  star: StarRating;
  fiveStarClass?: FiveStarClass; // chỉ khi star === 5
  area: string;
  address: string;
  roomTypes: RoomType[];
  contractContact?: string;
  phone?: string;
}

export interface Season {
  id: Id;
  name: string;
  type: 'peak' | 'off-peak';
  fromDate: string;
  toDate: string;
  year: number;
}

export interface MarketSegment {
  id: Id;
  name: string;
  code: string;
  description: string;
  badgeColor?: string;
}

export interface PriceCell {
  roomTypeId: Id;
  segmentId: Id;
  commonPrice: number;     // Giá quy tắc chung (VND)
  offerPrice?: number;     // Giá offer riêng theo hợp đồng (VND)
  surcharge?: number;      // Phụ thu cuối tuần / giường phụ (VND)
  note?: string;           // Ghi chú điều kiện
}

export interface PriceSheet {
  id: Id;
  hotelId: Id;
  seasonId: Id;
  year: number;
  status: PriceSheetStatus;
  cells: PriceCell[];
  sourcePdfUrl?: string;
  sourcePdfName?: string;
  sourcePdfSize?: string;
  returnedReason?: string;
  returnedBy?: string;
  returnedAt?: string;
  submittedAt?: string;
  approvedAt?: string;
  updatedAt: string;
  notes?: string;
}

export interface PriceSheetService {
  getHotels(): Promise<Hotel[]>;
  getSeasons(): Promise<Season[]>;
  getSegments(): Promise<MarketSegment[]>;
  getPriceSheet(hotelId: Id, seasonId: Id): Promise<PriceSheet>;
  saveDraft(sheet: PriceSheet): Promise<PriceSheet>;
  submitForApproval(id: Id, note?: string): Promise<PriceSheet>;
  copyFromSeason(
    targetHotelId: Id,
    targetSeasonId: Id,
    sourceSeasonId: Id,
    adjustPercent: number
  ): Promise<PriceSheet>;
  attachPdf(id: Id, fileName: string, fileSize?: string): Promise<PriceSheet>;
}
