import type { Id } from '@/types/common';
import type {
  Season,
  SeasonSummaryStats,
  SeasonHotelCoverage,
  SeasonFilterQuery,
  PaginatedSeasons,
  CreateSeasonInput,
  UpdateSeasonInput,
  DuplicateSeasonInput,
} from './season.types';

export interface SeasonApiService {
  getSeasons(query?: SeasonFilterQuery): Promise<PaginatedSeasons>;
  getSeasonById(id: Id): Promise<Season>;
  getSeasonStats(): Promise<SeasonSummaryStats>;
  getSeasonHotelCoverage(seasonId: Id): Promise<SeasonHotelCoverage>;
  createSeason(input: CreateSeasonInput): Promise<Season>;
  updateSeason(id: Id, input: UpdateSeasonInput): Promise<Season>;
  toggleSeasonStatus(id: Id): Promise<Season>;
  duplicateSeason(input: DuplicateSeasonInput): Promise<Season>;
  deleteSeason(id: Id): Promise<void>;
}
