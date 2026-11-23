import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { USE_MOCK } from '@/lib/config';
import { tourRequestsService } from '../services/tour-requests.api';
import type { TourRequest, TourRequestInput, TourRequestQuery } from '../services/tour-requests.types';

/** Đọc: người xem báo giá; ghi: người lập báo giá (chưa có mã quyền riêng cho yêu cầu tour). */
export function useTourRequestAccess() {
  const { can, user } = usePermissions();
  return { user, canWrite: can('quotes.edit') };
}
export function useTourRequests(query: TourRequestQuery) {
  const { user } = useTourRequestAccess();
  return useQuery({
    queryKey: ['tour-requests', user?.id, 'list', query],
    queryFn: () => tourRequestsService.list(query),
    enabled: !!user && !USE_MOCK,
  });
}
export function useTourRequest(id?: number) {
  const { user } = useTourRequestAccess();
  return useQuery({
    queryKey: ['tour-requests', user?.id, 'detail', id],
    queryFn: () => tourRequestsService.get(id!),
    enabled: !!user && !!id && !USE_MOCK,
  });
}
export function useTourRequestMutation(id?: number) {
  const cache = useQueryClient();
  const { user } = useTourRequestAccess();
  return useMutation({
    mutationFn: async (
      command: { kind: 'save'; input: TourRequestInput | Partial<TourRequestInput> } | { kind: 'delete' },
    ): Promise<TourRequest | void> => {
      if (command.kind === 'save')
        return id
          ? tourRequestsService.update(id, command.input)
          : tourRequestsService.create(command.input as TourRequestInput);
      if (!id) throw new Error('Chưa chọn yêu cầu tour.');
      return tourRequestsService.remove(id);
    },
    onSuccess: (request) => {
      if (request) cache.setQueryData(['tour-requests', user?.id, 'detail', request.id], request);
      else if (id) cache.removeQueries({ queryKey: ['tour-requests', user?.id, 'detail', id] });
      void cache.invalidateQueries({ queryKey: ['tour-requests'] });
    },
  });
}
