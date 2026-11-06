import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { catalogService } from '../services/catalog.service';
import type {
  ContractKindInput,
  MarketSegmentInput,
  SeasonInput,
  StarTierInput,
} from '../services/catalog.types';

export const catalogKeys = {
  all: ['catalog'] as const,
  regions: () => [...catalogKeys.all, 'regions'] as const,
  vehicleRegions: () => [...catalogKeys.all, 'vehicle-regions'] as const,
  seasons: () => [...catalogKeys.all, 'seasons'] as const,
  segments: () => [...catalogKeys.all, 'segments'] as const,
  starTiers: () => [...catalogKeys.all, 'star-tiers'] as const,
  contractKinds: () => [...catalogKeys.all, 'contract-kinds'] as const,
  usage: () => [...catalogKeys.all, 'usage'] as const,
};

/** Danh mục ít đổi → staleTime dài. */
const STALE = 5 * 60_000;

export const useRegions = () =>
  useQuery({ queryKey: catalogKeys.regions(), queryFn: catalogService.listRegions, staleTime: STALE });
/** Vùng miền cho quy tắc giá và NCC vận chuyển. */
export const useVehicleRegions = () =>
  useQuery({
    queryKey: catalogKeys.vehicleRegions(),
    queryFn: catalogService.listVehicleRegions,
    staleTime: STALE,
  });
export const useSeasons = () =>
  useQuery({ queryKey: catalogKeys.seasons(), queryFn: catalogService.listSeasons, staleTime: STALE });
export const useSegments = () =>
  useQuery({ queryKey: catalogKeys.segments(), queryFn: catalogService.listSegments, staleTime: STALE });
export const useStarTiers = () =>
  useQuery({ queryKey: catalogKeys.starTiers(), queryFn: catalogService.listStarTiers, staleTime: STALE });
/** Loại HĐ: form hợp đồng và phụ lục offer đều đọc danh mục này thay vì enum cứng. */
export const useContractKinds = () =>
  useQuery({
    queryKey: catalogKeys.contractKinds(),
    queryFn: catalogService.listContractKinds,
    staleTime: STALE,
  });
export const useCatalogUsage = () =>
  useQuery({ queryKey: catalogKeys.usage(), queryFn: catalogService.getUsage });

/** Danh mục đổi → mọi màn dùng mùa/phân khúc/hạng sao và Nhật ký đều tính lại. */
const invalidate = [catalogKeys.all, ['admin'], ['rules'], ['reports']];
/** Loại HĐ còn hiện ở form HĐ của NCC và bảng giá, nên phải làm mới thêm 2 nhánh này. */
const invalidateKinds = [...invalidate, ['suppliers'], ['price-sheets']];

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

export const useSaveContractKind = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: ContractKindInput }) =>
      id ? catalogService.updateContractKind(id, input) : catalogService.createContractKind(input),
    { invalidate: invalidateKinds, successMessage: (k) => `Đã lưu loại hợp đồng ${k.name}` },
  );
export const useSetContractKindDisabled = () =>
  useServiceMutation(
    ({ id, disabled }: { id: Id; disabled: boolean }) => catalogService.setContractKindDisabled(id, disabled),
    {
      invalidate: invalidateKinds,
      successMessage: (k) => (k.disabled ? `Đã khoá loại ${k.name}` : `Đã mở lại loại ${k.name}`),
    },
  );
export const useDeleteContractKind = () =>
  useServiceMutation(catalogService.deleteContractKind, {
    invalidate: invalidateKinds,
    successMessage: 'Đã xoá loại hợp đồng',
  });
