import type { Id, Paginated, ListQuery } from '@/types/common';

export type StarRating = 3 | 4 | 5;
export type FiveStarClass = 'international' | 'local' | 'near-threshold';
export type ContractStatus = 'active' | 'expiring_soon' | 'expired' | 'negotiating';
export type SheetStatus = 'approved' | 'pending' | 'returned' | 'draft' | 'none';

export interface RoomType extends Record<string, unknown> {
  id: Id;
  hotelId: Id;
  code: string;
  name: string;
  capacityAdults: number;
  capacityChildren: number;
  bedType: string;
  roomSizeM2: number;
  allotment: number;
  amenities: string[];
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HotelPriceSheetSummary extends Record<string, unknown> {
  id: Id;
  sheetCode: string;
  seasonName: string;
  seasonType: 'peak' | 'off-peak';
  seasonYear: number;
  status: SheetStatus;
  submittedBy: string;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  totalRooms: number;
  offerCount?: number;
}

export interface HotelContract extends Record<string, unknown> {
  id: Id;
  contractNumber: string;
  title: string;
  validFrom: string;
  validTo: string;
  status: ContractStatus;
  signedDate: string;
  fileName?: string;
  fileSize?: string;
  notes?: string;
}

export interface HotelSummary extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  star: StarRating;
  fiveStarClass?: FiveStarClass;
  area: string;
  district?: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  totalRoomTypes: number;
  totalRooms: number;
  contractNumber: string;
  contractValidFrom: string;
  contractValidTo: string;
  contractStatus: ContractStatus;
  priceSheetStatus: SheetStatus;
  activePriceSheetsCount: number;
  isActive: boolean;
  featuredAmenities: string[];
  thumbnailUrl?: string;
}

export interface SurchargePolicies {
  weekendPercent?: number;
  extraBedPrice?: number;
  childSurchargePrice?: number;
  holidaySurchargePrice?: number;
  breakfastPrice?: number;
}

export interface HotelDetail extends HotelSummary {
  description: string;
  website?: string;
  taxCode?: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  surchargePolicies: SurchargePolicies;
  roomTypes: RoomType[];
  priceSheets: HotelPriceSheetSummary[];
  contracts: HotelContract[];
}

export interface HotelQuery extends ListQuery {
  area?: string | 'all';
  star?: StarRating | 'all';
  fiveStarClass?: FiveStarClass | 'all';
  status?: 'active' | 'inactive' | 'all';
  contractStatus?: ContractStatus | 'all';
}

export interface CreateHotelInput {
  name: string;
  star: StarRating;
  fiveStarClass?: FiveStarClass;
  area: string;
  district?: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  contractNumber: string;
  contractValidFrom: string;
  contractValidTo: string;
  featuredAmenities: string[];
  description?: string;
  website?: string;
  checkInTime?: string;
  checkOutTime?: string;
}

export interface UpdateHotelInput extends Partial<CreateHotelInput> {
  id: Id;
  isActive?: boolean;
}

export interface CreateRoomTypeInput {
  hotelId: Id;
  code: string;
  name: string;
  capacityAdults: number;
  capacityChildren: number;
  bedType: string;
  roomSizeM2: number;
  allotment: number;
  amenities: string[];
  description?: string;
}

export interface UpdateRoomTypeInput extends Partial<CreateRoomTypeInput> {
  id: Id;
  isActive?: boolean;
}

export interface HotelOverviewStats {
  totalHotels: number;
  fiveStarCount: number;
  fiveStarInternational: number;
  fiveStarLocal: number;
  fiveStarNearThreshold: number;
  totalRoomTypes: number;
  priceCoveragePercent: number;
  expiringContractsCount: number;
  activeHotelsCount: number;
}

export interface HotelService {
  getHotels(query?: HotelQuery): Promise<Paginated<HotelSummary>>;
  getHotelStats(): Promise<HotelOverviewStats>;
  getHotelDetail(id: Id): Promise<HotelDetail>;
  createHotel(input: CreateHotelInput): Promise<HotelDetail>;
  updateHotel(input: UpdateHotelInput): Promise<HotelDetail>;
  toggleHotelStatus(id: Id): Promise<{ id: Id; isActive: boolean }>;
  deleteHotel(id: Id): Promise<{ success: boolean }>;
  createRoomType(input: CreateRoomTypeInput): Promise<RoomType>;
  updateRoomType(input: UpdateRoomTypeInput): Promise<RoomType>;
  deleteRoomType(hotelId: Id, roomTypeId: Id): Promise<{ success: boolean }>;
  toggleRoomTypeStatus(hotelId: Id, roomTypeId: Id): Promise<{ id: Id; isActive: boolean }>;
}
