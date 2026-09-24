import { httpClient } from '@/services/httpClient';
import type { StarRatingCategory, StarRatingCode, StarRatingService, UpdateStarRatingInput } from './starRating.types';
import type { HotelSummary } from '@/features/accommodation/services/hotel.types';

const path = '/admin/star-ratings';

export const starRatingApiService: StarRatingService = {
  listCategories: () => httpClient<StarRatingCategory[]>(path),
  updateCategory: ({ code, ...body }: UpdateStarRatingInput) =>
    httpClient<StarRatingCategory>(`${path}/${encodeURIComponent(code)}`, { method: 'PUT', body: JSON.stringify(body) }),
  setCategoryStatus: (code: StarRatingCode, isActive: boolean) =>
    httpClient<StarRatingCategory>(`${path}/${encodeURIComponent(code)}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),
  getLinkedHotels: (code: StarRatingCode) =>
    httpClient<HotelSummary[]>(`${path}/${encodeURIComponent(code)}/hotels`),
};
