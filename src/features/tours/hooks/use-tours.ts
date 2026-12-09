import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { toursService } from '../services/tours.api';
import { tourQuotationService } from '../services/tour-quotation.api';
import type { CreateTourInput, TourDayInput, TourQuery } from '../services/tours.types';

export function useTours(query: TourQuery) {
  const { user } = usePermissions();
  return useQuery({
    queryKey: ['tours', user?.id, query],
    queryFn: () => toursService.list(query),
    enabled: !!user,
  });
}
export function useTourCreators() {
  const { user } = usePermissions();
  return useQuery({
    queryKey: ['tours', user?.id, 'creators'],
    queryFn: () => toursService.creators(),
    enabled: !!user,
    staleTime: 60_000,
  });
}
export function useTour(id: string) {
  const { user } = usePermissions();
  return useQuery({
    queryKey: ['tour', user?.id, id],
    queryFn: () => toursService.get(id),
    enabled: !!user && !!id,
  });
}
export function useTourMutation(id?: string) {
  const cache = useQueryClient();
  const { user } = usePermissions();
  return useMutation({
    mutationFn: (
      command:
        | { kind: 'create'; input: CreateTourInput }
        | { kind: 'fromRequest'; requestId: number }
        | { kind: 'header'; input: Pick<CreateTourInput, 'name' | 'durationDays' | 'description'> }
        | { kind: 'status'; status: 'DRAFT' | 'ACTIVE' }
        | { kind: 'order'; order: number[] }
        | { kind: 'insert'; at: number }
        | { kind: 'removeDay'; dayNumber: number }
        | { kind: 'day'; dayNumber: number; input: TourDayInput },
    ) => {
      if (command.kind === 'create') return toursService.create(command.input);
      if (command.kind === 'fromRequest') return toursService.fromRequest(command.requestId);
      if (!id) throw new Error('Chưa xác định tour.');
      if (command.kind === 'status') return toursService.setStatus(id, command.status);
      if (command.kind === 'order') return toursService.reorderDays(id, command.order);
      if (command.kind === 'insert') return toursService.insertDay(id, command.at);
      if (command.kind === 'removeDay') return toursService.removeDay(id, command.dayNumber);
      return command.kind === 'header'
        ? toursService.update(id, command.input)
        : toursService.saveDay(id, command.dayNumber, command.input);
    },
    onSuccess: (tour, command) => {
      cache.setQueryData(['tour', user?.id, String(tour.id)], tour);
      void cache.invalidateQueries({ queryKey: ['tours'] });
      if (command.kind === 'fromRequest')
        void cache.invalidateQueries({ queryKey: ['tour-requests', user?.id] });
    },
  });
}

/** Xem trước trạng thái giá + gợi ý số lượng theo đoàn — chỉ chạy khi đã có ngày đi và phân khúc. */
export function usePricePreview(
  tourId: string,
  startDate: string,
  segmentId: number | null,
  paying: number | null,
  foc: number | null,
) {
  const { user } = usePermissions();
  return useQuery({
    queryKey: ['tour-price-preview', user?.id, tourId, startDate, segmentId, paying, foc],
    queryFn: () =>
      tourQuotationService.preview(tourId, startDate, segmentId!, paying ?? undefined, foc ?? undefined),
    enabled: !!user && !!tourId && /^\d{4}-\d{2}-\d{2}$/.test(startDate) && !!segmentId,
  });
}
