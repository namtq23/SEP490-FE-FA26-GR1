import { isMock } from '@/lib/config';
import type { Id } from '@/types/common';
import type {
  ContractKindInput,
  ContractKindItem,
  MarketSegment,
  MarketSegmentInput,
  Region,
  Season,
  SeasonInput,
  StarTier,
  StarTierInput,
  VehicleRegion,
} from './catalog.types';
import { catalogApi } from './catalog.api';
import { catalogMock } from './catalog.mock';

/** Mức dùng của danh mục (chặn xoá khi đã liên kết). */
export interface CatalogUsage {
  /** Số bảng giá theo mùa. */
  seasons: Record<Id, number>;
  /** Số bảng giá và báo giá dùng phân khúc. */
  segments: Record<Id, { sheets: number; quotes: number }>;
  /** Số khách sạn theo hạng sao. */
  starTiers: Record<Id, number>;
  /** Số HĐ + phụ lục theo loại HĐ. */
  contractKinds: Record<Id, number>;
}

export interface CatalogService {
  listRegions(): Promise<Region[]>;
  /** Vùng miền cho quy tắc giá và NCC vận chuyển (Miền Bắc / Trung / Nam). */
  listVehicleRegions(): Promise<VehicleRegion[]>;
  listSeasons(): Promise<Season[]>;
  createSeason(input: SeasonInput): Promise<Season>;
  updateSeason(id: Id, input: SeasonInput): Promise<Season>;
  /** "Tắt mùa thay vì xoá" ⇄ bật lại. */
  setSeasonDisabled(id: Id, disabled: boolean): Promise<Season>;
  deleteSeason(id: Id): Promise<void>;
  listSegments(): Promise<MarketSegment[]>;
  createSegment(input: MarketSegmentInput): Promise<MarketSegment>;
  updateSegment(id: Id, input: MarketSegmentInput): Promise<MarketSegment>;
  setSegmentDisabled(id: Id, disabled: boolean): Promise<MarketSegment>;
  deleteSegment(id: Id): Promise<void>;
  /** Loại HĐ dùng cho cả form HĐ và phụ lục offer; `usageCount` để chặn xoá. */
  listContractKinds(): Promise<ContractKindItem[]>;
  createContractKind(input: ContractKindInput): Promise<ContractKindItem>;
  updateContractKind(id: Id, input: ContractKindInput): Promise<ContractKindItem>;
  /** Khoá loại thay cho xoá khi đã có HĐ dùng ⇄ mở lại. */
  setContractKindDisabled(id: Id, disabled: boolean): Promise<ContractKindItem>;
  deleteContractKind(id: Id): Promise<void>;
  listStarTiers(): Promise<StarTier[]>;
  createStarTier(input: StarTierInput): Promise<StarTier>;
  updateStarTier(id: Id, input: StarTierInput): Promise<StarTier>;
  deleteStarTier(id: Id): Promise<void>;
  getUsage(): Promise<CatalogUsage>;
}

/** Danh mục nền (mùa, phân khúc, hạng sao, loại HĐ, khu vực): API thật khi tắt mock `catalog` (VITE_REAL_API_FEATURES). */
export const catalogService: CatalogService = isMock('catalog') ? catalogMock : catalogApi;
