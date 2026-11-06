import { useCallback, useMemo, useState } from 'react';
import type { Id, ISODate } from '@/types/common';
import { usePricingContext } from '@/features/rules/hooks/use-rules';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { useSupplier } from '@/features/suppliers/hooks/use-suppliers';
import { buildPeekMatrix, peekRules } from '../utils/price-peek';
import { useRateSearch } from './use-rates';

/** Mục cần xem nhanh: NCC (bắt buộc), mục dịch vụ & phân khúc để tô sẵn, ngày dùng. */
export interface PricePeekTarget {
  supplierId: Id;
  serviceItemId?: Id;
  useDate: ISODate;
  segmentId?: Id;
}

/**
 * Trạng thái mở/đóng của `PricePeek`. Dùng:
 * `const peek = usePricePeek(); peek.open({ supplierId, useDate }); <PricePeek {...peek.props} />`.
 */
export function usePricePeek() {
  const [target, setTarget] = useState<PricePeekTarget | null>(null);
  const open = useCallback((t: PricePeekTarget) => setTarget(t), []);
  const close = useCallback(() => setTarget(null), []);
  const props = useMemo(
    () => ({
      open: !!target,
      onOpenChange: (o: boolean) => {
        if (!o) setTarget(null);
      },
      supplierId: target?.supplierId,
      serviceItemId: target?.serviceItemId,
      useDate: target?.useDate ?? '',
      segmentId: target?.segmentId,
    }),
    [target],
  );
  return { target, open, close, props };
}

/** Dữ liệu xem nhanh: ma trận mùa áp dụng + mùa trước, hồ sơ NCC, quy tắc áp vào ngày dùng. */
export function usePricePeekData(supplierId: Id | undefined, useDate: ISODate, segmentId?: Id) {
  const enabled = !!supplierId && !!useDate;
  const rates = useRateSearch({ supplierId, useDate, onlyValid: false }, enabled);
  const profile = useSupplier(supplierId);
  const pricing = usePricingContext(enabled ? useDate : undefined);
  const seasons = useSeasons();
  const matrix = useMemo(() => (rates.data ? buildPeekMatrix(rates.data) : null), [rates.data]);
  const supplier = profile.data?.supplier;
  const rules = useMemo(
    () =>
      supplier && pricing.data
        ? peekRules(
            pricing.data.rules,
            {
              serviceType: supplier.type,
              supplierId: supplier.id,
              starTierId: supplier.hotel?.starTierId,
              regionId: supplier.regionId,
              vehicleRegionId: supplier.vehicleRegionId,
            },
            useDate,
            pricing.data.seasons,
            segmentId,
          )
        : undefined,
    [supplier, pricing.data, useDate, segmentId],
  );
  const seasonName = useCallback(
    (id?: Id) => seasons.data?.find((s) => s.id === id)?.name ?? '',
    [seasons.data],
  );
  return {
    matrix,
    profile: profile.data,
    rules,
    seasonName,
    isLoading: rates.isLoading || profile.isLoading,
    isError: rates.isError || profile.isError,
    refetch: () => {
      void rates.refetch();
      void profile.refetch();
    },
  };
}
