import { useQuery } from '@tanstack/react-query';
import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import { getEffectiveRates, type EffectiveContext } from '../services/rate-effective.api';

/** Giá thực của các ô theo ngữ cảnh đoàn; chỉ chạy với API thật và khi đã có ngữ cảnh. */
export function useEffectiveRates(cellIds: Id[], ctx: EffectiveContext | null) {
  return useQuery({
    queryKey: ['rates', 'effective', cellIds, ctx],
    queryFn: () => getEffectiveRates(cellIds, ctx!),
    enabled: !USE_MOCK && !!ctx && cellIds.length > 0,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

/** Ngữ cảnh đoàn từ ô nhập tay: ít nhất một trong số đêm/số khách được điền, ô trống coi như 1. */
export function parseGroupContext(input: {
  startDate: string;
  nights: string;
  pax: string;
  segmentId?: Id;
}): EffectiveContext | null {
  if (!input.nights.trim() && !input.pax.trim()) return null;
  const nights = input.nights.trim() ? Number(input.nights) : 1;
  const pax = input.pax.trim() ? Number(input.pax) : 1;
  if (!Number.isInteger(nights) || nights < 1 || nights > 60) return null;
  if (!Number.isInteger(pax) || pax < 1 || pax > 1000) return null;
  return { startDate: input.startDate, nights, payingGuestCount: pax, segmentId: input.segmentId };
}
