import { useMemo } from 'react';
import { today } from '@/lib/clock';
import {
  useRegions,
  useSeasons,
  useSegments,
  useStarTiers,
  useVehicleRegions,
} from '@/features/settings/hooks/use-catalog';
import type { ExampleLookup } from '../utils/rule-example';
import { catalogNames } from '../utils/rule-format';
import { usePricingEvents } from './use-pricing-events';
import { useRuleSamples } from './use-rules';

/** Danh mục + dòng mẫu cho trình sửa quy tắc, bảng quy tắc và ví dụ trước/sau. */
export function useRuleLookup() {
  const starTiers = useStarTiers();
  const segments = useSegments();
  const seasons = useSeasons();
  const regions = useRegions();
  const vehicleRegions = useVehicleRegions();
  const samples = useRuleSamples();
  const events = usePricingEvents();

  const name = useMemo(
    () =>
      catalogNames({
        starTiers: starTiers.data,
        segments: segments.data,
        seasons: seasons.data,
        regions: regions.data,
        vehicleRegions: vehicleRegions.data,
        events,
      }),
    [starTiers.data, segments.data, seasons.data, regions.data, vehicleRegions.data, events],
  );
  const lookup = useMemo<ExampleLookup>(
    () => ({
      today: today(),
      seasons: (seasons.data ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        startDate: s.startDate,
        endDate: s.endDate,
        priority: s.priority,
      })),
      name,
    }),
    [seasons.data, name],
  );

  return {
    name,
    lookup,
    starTiers: starTiers.data ?? [],
    segments: segments.data ?? [],
    seasons: seasons.data ?? [],
    regions: regions.data ?? [],
    vehicleRegions: vehicleRegions.data ?? [],
    samples: samples.data ?? [],
    isLoading:
      starTiers.isLoading ||
      segments.isLoading ||
      seasons.isLoading ||
      regions.isLoading ||
      vehicleRegions.isLoading,
  };
}

export type RuleLookup = ReturnType<typeof useRuleLookup>;
