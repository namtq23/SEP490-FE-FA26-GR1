import { httpClient } from '@/lib/http-client';
import type { CatalogService } from './catalog.service';

export const catalogApi: CatalogService = {
  listRegions: () => httpClient.get('/regions'),
  listSeasons: () => httpClient.get('/seasons'),
  createSeason: (input) => httpClient.post('/seasons', input),
  updateSeason: (id, input) => httpClient.put(`/seasons/${id}`, input),
  setSeasonDisabled: (id, disabled) => httpClient.patch(`/seasons/${id}/status`, { disabled }),
  deleteSeason: (id) => httpClient.delete(`/seasons/${id}`),
  listSegments: () => httpClient.get('/market-segments'),
  createSegment: (input) => httpClient.post('/market-segments', input),
  updateSegment: (id, input) => httpClient.put(`/market-segments/${id}`, input),
  setSegmentDisabled: (id, disabled) => httpClient.patch(`/market-segments/${id}/status`, { disabled }),
  deleteSegment: (id) => httpClient.delete(`/market-segments/${id}`),
  listStarTiers: () => httpClient.get('/star-tiers'),
  createStarTier: (input) => httpClient.post('/star-tiers', input),
  updateStarTier: (id, input) => httpClient.put(`/star-tiers/${id}`, input),
  deleteStarTier: (id) => httpClient.delete(`/star-tiers/${id}`),
  getUsage: () => httpClient.get('/catalog/usage'),
};
