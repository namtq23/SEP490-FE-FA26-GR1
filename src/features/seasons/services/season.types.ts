import type { Id, Paginated, ListQuery } from '@/types/common';

export type SeasonType = 'peak' | 'off-peak' | 'shoulder' | 'holiday';
export type SeasonStatus = 'active' | 'upcoming' | 'expired' | 'inactive';

export interface Season extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  type: SeasonType;
  year: number;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  priority: number; // 1 - 10
  defaultSurchargePercent: number; // e.g. 20, 0, -10, 35
  status: SeasonStatus;
  description: string;
  hotelCoverageCount: number;
  totalHotelsCount: number;
  linkedRulesCount: number;
  applicableMarkets?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AreaCoverageDetail {
  areaId: string;
  areaName: string;
  completedHotels: number;
  totalHotels: number;
  coveragePercent: number;
  hotels: {
    id: Id;
    name: string;
    star: number;
    priceSheetStatus: 'approved' | 'pending' | 'missing';
    updatedAt?: string;
  }[];
}

export interface SeasonHotelCoverage {
  seasonId: Id;
  seasonCode: string;
  seasonName: string;
  totalCompleted: number;
  totalHotels: number;
  overallCoveragePercent: number;
  areaBreakdown: AreaCoverageDetail[];
}

export interface SeasonSummaryStats {
  totalSeasons: number;
  activeSeasons: number;
  peakSeasons: number;
  upcomingSeasons: number;
  avgCoveragePercent: number;
}

export type SeasonStatsData = SeasonSummaryStats;

export interface SeasonFilterQuery extends ListQuery {
  type?: SeasonType | 'all';
  year?: number | 'all';
  status?: SeasonStatus | 'all';
}

export interface CreateSeasonInput {
  code: string;
  name: string;
  type: SeasonType;
  year: number;
  fromDate: string;
  toDate: string;
  priority: number;
  defaultSurchargePercent: number;
  description?: string;
  isActive?: boolean;
}

export interface UpdateSeasonInput extends Partial<CreateSeasonInput> {
  status?: SeasonStatus;
}

export interface DuplicateSeasonInput {
  sourceSeasonId: Id;
  targetCode: string;
  targetName: string;
  targetYear: number;
  fromDate: string;
  toDate: string;
  priority: number;
  defaultSurchargePercent: number;
  copyRules?: boolean;
}

export type PaginatedSeasons = Paginated<Season>;
