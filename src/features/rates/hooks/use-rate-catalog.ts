import { useCallback } from 'react';
import type { Id } from '@/types/common';
import { useRegions, useSegments, useStarTiers } from '@/features/settings/hooks/use-catalog';

/** Danh mục để hiển thị Kho giá (tên phân khúc, khu vực, hạng sao). */
export function useRateCatalog() {
  const segments = useSegments();
  const regions = useRegions();
  const starTiers = useStarTiers();
  const segmentName = useCallback(
    (id: Id) => (id === 'all' ? 'Mọi phân khúc' : (segments.data?.find((s) => s.id === id)?.name ?? '')),
    [segments.data],
  );
  const regionName = useCallback(
    (id?: Id) => regions.data?.find((r) => r.id === id)?.name ?? '',
    [regions.data],
  );
  const starTierName = useCallback(
    (id?: Id) => (id ? (starTiers.data?.find((t) => t.id === id)?.name ?? '') : ''),
    [starTiers.data],
  );
  return {
    segments: segments.data ?? [],
    regions: regions.data ?? [],
    starTiers: starTiers.data ?? [],
    segmentName,
    regionName,
    starTierName,
  };
}
