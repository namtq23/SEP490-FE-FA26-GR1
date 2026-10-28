import { useMemo } from 'react';
import type { Id, ISODate } from '@/types/common';
import { useRegions, useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useSuppliers } from '@/features/suppliers/hooks/use-suppliers';
import type { RateEntry } from '../services/rate.types';
import type { BoardColumn, CompareItem } from '../utils/compare-board';
import { pickApplicable } from '../utils/rate-grouping';
import { rateValidity } from '../utils/rate-validity';
import { useItemRates } from './use-rates';

/** Ô áp dụng của một mục cho (phân khúc, ngày) — tính lại hiệu lực theo ngày đó. */
export function entryFor(entries: readonly RateEntry[], serviceItemId: Id, segmentId: Id, date: ISODate) {
  return pickApplicable(
    entries
      .filter(
        (e) => e.serviceItemId === serviceItemId && (e.segmentId === segmentId || e.segmentId === 'all'),
      )
      .map((e) => ({ ...e, validity: rateValidity(e.validFrom, e.validTo, date) })),
  );
}

/** Cột bảng so sánh: ô theo phân khúc đang so + hạng sao, điểm khảo sát, khu vực của NCC. */
export function useBoardColumns(items: CompareItem[], useDate: ISODate, segmentId: Id | undefined) {
  const ids = useMemo(() => items.map((i) => i.serviceItemId), [items]);
  const rates = useItemRates(ids, useDate);
  const suppliers = useSuppliers();
  const starTiers = useStarTiers();
  const regions = useRegions();
  const columns = useMemo<BoardColumn[]>(() => {
    const summaries = new Map(suppliers.data?.map((s) => [s.supplier.id, s]));
    return items.map((item) => {
      const summary = summaries.get(item.supplierId);
      const tier = starTiers.data?.find((t) => t.id === item.starTierId);
      return {
        item,
        entry:
          segmentId && rates.data
            ? (entryFor(rates.data, item.serviceItemId, segmentId, useDate) ?? null)
            : null,
        stars: tier?.stars,
        starTierName: tier?.name,
        surveyScore: summary?.latestSurvey?.score ?? null,
        regionName: regions.data?.find((r) => r.id === item.regionId)?.name,
      };
    });
  }, [items, rates.data, suppliers.data, starTiers.data, regions.data, segmentId, useDate]);
  return { columns, entries: rates.data ?? [], isLoading: rates.isLoading };
}
