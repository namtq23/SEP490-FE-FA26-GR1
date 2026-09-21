import type { FiveStarClass, HotelSummary, StarRating } from '@/features/accommodation/services/hotel.types';

export type StarRatingCode = '3' | '4' | '5-international' | '5-local' | '5-near-threshold';

export interface StarRatingCategory {
  code: StarRatingCode;
  star: StarRating;
  fiveStarClass?: FiveStarClass;
  name: string;
  description: string;
  isActive: boolean;
  linkedHotelsCount: number;
  updatedAt: string;
}

export interface UpdateStarRatingInput {
  code: StarRatingCode;
  name: string;
  description: string;
}

export interface StarRatingService {
  listCategories(): Promise<StarRatingCategory[]>;
  updateCategory(input: UpdateStarRatingInput): Promise<StarRatingCategory>;
  setCategoryStatus(code: StarRatingCode, isActive: boolean): Promise<StarRatingCategory>;
  getLinkedHotels(code: StarRatingCode): Promise<HotelSummary[]>;
}
