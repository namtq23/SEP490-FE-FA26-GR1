import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { catalogService } from '../services/catalog.service';
import type { MarketSegmentInput, SeasonInput, StarTierInput } from '../services/catalog.types';

export const catalogKeys = {
  all: ['catalog'] as const,
  regions: () => [...catalogKeys.all, 'regions'] as const,
  seasons: () => [...catalogKeys.all, 'seasons'] as const,
  segments: () => [...catalogKeys.all, 'segments'] as const,
  starTiers: () => [...catalogKeys.all, 'star-tiers'] as const,
  usage: () => [...catalogKeys.all, 'usage'] as const,
};

/** Danh mục ít đổi → staleTime dài. */
const STALE = 5 * 60_000;

export const useRegions = () =>
  useQuery({ queryKey: catalogKeys.regions(), queryFn: catalogService.listRegions, staleTime: STALE });
export const useSeasons = () =>
  useQuery({ queryKey: catalogKeys.seasons(), queryFn: catalogService.listSeasons, staleTime: STALE });
export const useSegments = () =>
  useQuery({ queryKey: catalogKeys.segments(), queryFn: catalogService.listSegments, staleTime: STALE });
export const useStarTiers = () =>
  useQuery({ queryKey: catalogKeys.starTiers(), queryFn: catalogService.listStarTiers, staleTime: STALE });
export const useCatalogUsage = () =>
  useQuery({ queryKey: catalogKeys.usage(), queryFn: catalogService.getUsage });

/** Danh mục đổi → mọi màn dùng mùa/phân khúc/hạng sao và Nhật ký đều tính lại. */
const invalidate = [catalogKeys.all, ['admin'], ['rules'], ['reports']];

export const useSaveSeason = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: SeasonInput }) =>
      id ? catalogService.updateSeason(id, input) : catalogService.createSeason(input),
    { invalidate, successMessage: (s) => `Đã lưu mùa ${s.name}` },
  );
export const useSetSeasonDisabled = () =>
  useServiceMutation(
    ({ id, disabled }: { id: Id; disabled: boolean }) => catalogService.setSeasonDisabled(id, disabled),
    { invalidate, successMessage: (s) => (s.disabled ? `Đã tắt mùa ${s.name}` : `Đã bật lại mùa ${s.name}`) },
  );
export const useDeleteSeason = () =>
  useServiceMutation(catalogService.deleteSeason, { invalidate, successMessage: 'Đã xoá mùa' });

export const useSaveSegment = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: MarketSegmentInput }) =>
      id ? catalogService.updateSegment(id, input) : catalogService.createSegment(input),
    { invalidate, successMessage: (s) => `Đã lưu phân khúc ${s.name}` },
  );
export const useSetSegmentDisabled = () =>
  useServiceMutation(
    ({ id, disabled }: { id: Id; disabled: boolean }) => catalogService.setSegmentDisabled(id, disabled),
    {
      invalidate,
      successMessage: (s) => (s.disabled ? `Đã tắt phân khúc ${s.name}` : `Đã bật lại phân khúc ${s.name}`),
    },
  );
export const useDeleteSegment = () =>
  useServiceMutation(catalogService.deleteSegment, { invalidate, successMessage: 'Đã xoá phân khúc' });

export const useSaveStarTier = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: StarTierInput }) =>
      id ? catalogService.updateStarTier(id, input) : catalogService.createStarTier(input),
    { invalidate, successMessage: (t) => `Đã lưu hạng ${t.name}` },
  );
export const useDeleteStarTier = () =>
  useServiceMutation(catalogService.deleteStarTier, { invalidate, successMessage: 'Đã xoá hạng sao' });
