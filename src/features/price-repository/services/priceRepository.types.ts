import type { Id, Paginated, ListQuery } from '@/types/common';

export type ContractStatus = 'active' | 'expiring_soon' | 'expired';

export interface RoomType {
  id: Id;
  name: string;
  capacity: number;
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
  offerPrice?: number; // Giá offer hợp đồng (VND)
  surcharge?: number; // Phụ thu cuối tuần / lễ
  note?: string;
}

export interface PriceRepositoryItem extends Record<string, unknown> {
  id: Id;
  sheetCode: string;
  hotelId: Id;
  hotelName: string;
  star: 3 | 4 | 5;
  fiveStarClass?: 'international' | 'local' | 'near-threshold';
  area: string;
  address: string;
  seasonId: Id;
  seasonName: string;
  seasonType: 'peak' | 'off-peak';
  year: number;
  contractNumber: string;
  contractStatus: ContractStatus;
  validFrom: string;
  validTo: string;
  approvedBy: {
    name: string;
    role: string;
  };
  approvedAt: string;
  sourcePdfUrl?: string;
  sourcePdfName?: string;
  totalRooms: number;
  roomTypes: RoomType[];
  segments: MarketSegment[];
  cells: PriceCell[];
  version: string;
  priceRange: {
    min: number;
    max: number;
  };
}

export interface PriceRepositoryStats {
  totalActiveSheets: number;
  totalHotelsCovered: number;
  peakSeasonCoverage: number;
  expiringContractsCount: number;
}

export interface PriceVersionHistoryItem {
  versionId: Id;
  versionLabel: string;
  seasonName: string;
  seasonYear: number;
  validPeriod: string;
  approvedAt: string;
  approvedBy: string;
  avgRoomPrice: number; // VND
  priceChangePercentVsPrevYear?: number;
  note?: string;
}

export interface PriceRepositoryQuery extends ListQuery {
  year?: number | 'all';
  season?: string;
  area?: string;
  star?: 3 | 4 | 5 | 'all';
  contractStatus?: ContractStatus | 'all';
  search?: string;
}

export interface PriceRepositoryService {
  getStats(): Promise<PriceRepositoryStats>;
  listRepository(query?: PriceRepositoryQuery): Promise<Paginated<PriceRepositoryItem>>;
  getItemById(id: Id): Promise<PriceRepositoryItem>;
  getVersionHistory(hotelId: Id): Promise<PriceVersionHistoryItem[]>;
  exportRepository(query?: PriceRepositoryQuery): Promise<{ downloadUrl: string; fileName: string }>;
}
