import { httpClient } from '@/lib/http-client';
import type { CatalogService, CatalogUsage } from './catalog.service';
import type {
  ContractKindInput,
  ContractKindItem,
  EquivalentTier,
  MarketSegment,
  MarketSegmentInput,
  Region,
  Season,
  SeasonInput,
  SeasonType,
  StarTier,
  StarTierInput,
} from './catalog.types';

/* ------------------------------------------------------------------ */
/*  Kiểu dữ liệu từ Backend (Postgres / Express)                     */
/* ------------------------------------------------------------------ */

interface BeSeason {
  id: number;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  seasonType: 'PEAK' | 'OFF_PEAK' | 'SHOULDER' | 'HOLIDAY' | null;
  priority: number;
  defaultSurchargePct: number;
  disabled: boolean;
}

interface BeSegment {
  id: number;
  code: string;
  name: string;
  description: string | null;
  markupMin: number | null;
  markupMax: number | null;
  countries: string[];
  sortOrder: number;
  disabled: boolean;
}

interface BeStarTier {
  id: number;
  code: string;
  name: string;
  stars: 3 | 4 | 5;
  equivalentTier: 'STANDARD' | 'INTERNATIONAL' | 'LOCAL' | 'NEAR_THRESHOLD';
  sortOrder: number;
}

interface BeContractKind {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isAddendum: boolean;
  sortOrder: number;
  disabled: boolean;
  usageCount: number;
}

interface BeRegion {
  id: number;
  code: string;
  name: string;
}

/* ------------------------------------------------------------------ */
/*  Mapping: BE response ↔ FE type                                    */
/* ------------------------------------------------------------------ */

const SEASON_TYPE_FROM_BE: Record<string, SeasonType> = {
  PEAK: 'peak',
  OFF_PEAK: 'off_peak',
  SHOULDER: 'shoulder',
  HOLIDAY: 'holiday',
};
const SEASON_TYPE_TO_BE: Record<SeasonType, string> = {
  peak: 'PEAK',
  off_peak: 'OFF_PEAK',
  shoulder: 'SHOULDER',
  holiday: 'HOLIDAY',
};

const EQUIV_TIER_FROM_BE: Record<string, EquivalentTier> = {
  STANDARD: 'standard',
  INTERNATIONAL: 'international',
  LOCAL: 'local',
  NEAR_THRESHOLD: 'near_threshold',
};
const EQUIV_TIER_TO_BE: Record<EquivalentTier, string> = {
  standard: 'STANDARD',
  international: 'INTERNATIONAL',
  local: 'LOCAL',
  near_threshold: 'NEAR_THRESHOLD',
};

function mapSeason(be: BeSeason): Season {
  return {
    id: String(be.id),
    code: be.code,
    name: be.name,
    type: SEASON_TYPE_FROM_BE[be.seasonType ?? ''] ?? 'shoulder',
    startDate: be.startDate,
    endDate: be.endDate,
    priority: be.priority,
    defaultSurchargePct: be.defaultSurchargePct,
    disabled: be.disabled || undefined,
  };
}

function mapSegment(be: BeSegment): MarketSegment {
  return {
    id: String(be.id),
    code: be.code,
    name: be.name,
    countries: be.countries,
    markupMinPct: be.markupMin ?? 0,
    markupMaxPct: be.markupMax ?? 0,
    ...(be.markupMin == null && { markupMinUnset: true as const }),
    surchargeNote: be.description ?? undefined,
    sortOrder: be.sortOrder,
    disabled: be.disabled || undefined,
  };
}

function mapStarTier(be: BeStarTier): StarTier {
  return {
    id: String(be.id),
    code: be.code,
    name: be.name,
    stars: be.stars,
    equivalentTier: EQUIV_TIER_FROM_BE[be.equivalentTier] ?? 'standard',
    sortOrder: be.sortOrder,
  };
}

function mapContractKind(be: BeContractKind): ContractKindItem {
  return {
    id: String(be.id),
    code: be.code,
    name: be.name,
    description: be.description ?? undefined,
    isAddendum: be.isAddendum,
    sortOrder: be.sortOrder,
    disabled: be.disabled || undefined,
    usageCount: be.usageCount,
  };
}

function mapRegion(be: BeRegion): Region {
  return { id: String(be.id), code: be.code, name: be.name };
}

function toSeasonBody(input: SeasonInput) {
  return {
    code: input.code,
    name: input.name,
    startDate: input.startDate,
    endDate: input.endDate,
    seasonType: SEASON_TYPE_TO_BE[input.type],
    priority: input.priority,
    defaultSurchargePct: input.defaultSurchargePct,
  };
}

function toSegmentBody(input: MarketSegmentInput) {
  return {
    code: input.code,
    name: input.name,
    countries: input.countries,
    markupMin: input.markupMinPct,
    markupMax: input.markupMaxPct,
    description: input.surchargeNote ?? null,
  };
}

function toKindBody(input: ContractKindInput) {
  return {
    code: input.code,
    name: input.name,
    description: input.description ?? null,
    isAddendum: input.isAddendum,
  };
}

function toStarTierBody(input: StarTierInput) {
  return {
    code: input.code,
    name: input.name,
    stars: input.stars,
    equivalentTier: EQUIV_TIER_TO_BE[input.equivalentTier],
  };
}

/* ------------------------------------------------------------------ */
/*  CatalogService implementation (gọi API thật)                      */
/* ------------------------------------------------------------------ */

export const catalogApi: CatalogService = {
  listRegions: async () => (await httpClient.get<BeRegion[]>('/catalog/regions')).map(mapRegion),
  listVehicleRegions: async () =>
    (await httpClient.get<BeRegion[]>('/catalog/vehicle-regions')).map(mapRegion),
  listSeasons: async () => (await httpClient.get<BeSeason[]>('/catalog/seasons')).map(mapSeason),
  createSeason: async (input) =>
    mapSeason(await httpClient.post<BeSeason>('/catalog/seasons', toSeasonBody(input))),
  updateSeason: async (id, input) =>
    mapSeason(await httpClient.patch<BeSeason>(`/catalog/seasons/${id}`, toSeasonBody(input))),
  setSeasonDisabled: async (id, disabled) =>
    mapSeason(await httpClient.patch<BeSeason>(`/catalog/seasons/${id}/status`, { disabled })),
  deleteSeason: (id) => httpClient.delete<void>(`/catalog/seasons/${id}`),
  listSegments: async () => (await httpClient.get<BeSegment[]>('/catalog/market-segments')).map(mapSegment),
  createSegment: async (input) =>
    mapSegment(await httpClient.post<BeSegment>('/catalog/market-segments', toSegmentBody(input))),
  updateSegment: async (id, input) =>
    mapSegment(await httpClient.patch<BeSegment>(`/catalog/market-segments/${id}`, toSegmentBody(input))),
  setSegmentDisabled: async (id, disabled) =>
    mapSegment(await httpClient.patch<BeSegment>(`/catalog/market-segments/${id}/status`, { disabled })),
  deleteSegment: (id) => httpClient.delete<void>(`/catalog/market-segments/${id}`),
  listContractKinds: async () =>
    (await httpClient.get<BeContractKind[]>('/catalog/contract-kinds')).map(mapContractKind),
  createContractKind: async (input) =>
    mapContractKind(await httpClient.post<BeContractKind>('/catalog/contract-kinds', toKindBody(input))),
  updateContractKind: async (id, input) =>
    mapContractKind(
      await httpClient.patch<BeContractKind>(`/catalog/contract-kinds/${id}`, toKindBody(input)),
    ),
  setContractKindDisabled: async (id, disabled) =>
    mapContractKind(
      await httpClient.patch<BeContractKind>(`/catalog/contract-kinds/${id}/status`, { disabled }),
    ),
  deleteContractKind: (id) => httpClient.delete<void>(`/catalog/contract-kinds/${id}`),
  listStarTiers: async () => (await httpClient.get<BeStarTier[]>('/catalog/star-tiers')).map(mapStarTier),
  createStarTier: async (input) =>
    mapStarTier(await httpClient.post<BeStarTier>('/catalog/star-tiers', toStarTierBody(input))),
  updateStarTier: async (id, input) =>
    mapStarTier(await httpClient.patch<BeStarTier>(`/catalog/star-tiers/${id}`, toStarTierBody(input))),
  deleteStarTier: (id) => httpClient.delete<void>(`/catalog/star-tiers/${id}`),
  getUsage: () => httpClient.get<CatalogUsage>('/catalog/usage'),
};
