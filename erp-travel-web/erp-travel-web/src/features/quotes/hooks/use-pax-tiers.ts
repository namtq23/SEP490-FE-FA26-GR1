import { useMemo } from 'react';
import { now } from '@/lib/clock';
import type { Quotation } from '../services/quotation.types';
import { computeTierTable, focPolicyOf, type TierRow } from '../utils/pax-tiers';
import type { PricingContext } from '../utils/pricing.types';
import { useVehicleChoices } from './use-quotes';

/** Bảng bậc pax × phương án (CAP-23) — tính phía client, xe cùng tuyến lấy từ Kho giá. */
export function usePaxTiers(quote: Quotation | undefined, ctx: PricingContext | undefined) {
  const vehicles = useVehicleChoices(quote);
  const rows = useMemo<TierRow[] | undefined>(
    () => (quote && ctx && vehicles.data ? computeTierTable(quote, ctx, vehicles.data, now()) : undefined),
    [quote, ctx, vehicles.data],
  );
  return {
    rows,
    focPerPaying: quote ? focPolicyOf(quote) : 15,
    isLoading: vehicles.isLoading,
    error: vehicles.error,
  };
}
