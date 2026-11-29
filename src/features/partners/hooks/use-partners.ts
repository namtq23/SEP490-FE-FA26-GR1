import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { USE_MOCK } from '@/lib/config';
import { partnersService } from '../services/partners.api';
import type {
  AssignOwnerInput,
  BulkTransferInput,
  Partner,
  PartnerInput,
  PartnerQuery,
} from '../services/partners.types';

export function usePartnerAccess() {
  const { can, user, codes } = usePermissions();
  return {
    user,
    canWrite: can('quotes.edit') || can('admin.edit'),
    canDelete: can('admin.edit'),
    /** Trưởng BP Thị trường: gán / chuyển sale phụ trách (BE `partner.assign`). */
    canAssign: codes?.includes('partner.assign') ?? false,
    /** Xem mọi mã khách và lọc theo sale phụ trách (BE `partner.view_all`). */
    canViewAll: codes?.includes('partner.view_all') ?? false,
  };
}
export function usePartners(query: PartnerQuery) {
  const { user } = usePartnerAccess();
  return useQuery({
    queryKey: ['partners', user?.id, 'list', query],
    queryFn: () => partnersService.list(query),
    enabled: !!user && !USE_MOCK,
  });
}
export function usePartner(id?: number) {
  const { user } = usePartnerAccess();
  return useQuery({
    queryKey: ['partners', user?.id, 'detail', id],
    queryFn: () => partnersService.get(id!),
    enabled: !!user && !!id && !USE_MOCK,
  });
}
export function usePartnerMutation(id?: number) {
  const cache = useQueryClient();
  const { user } = usePartnerAccess();
  return useMutation({
    mutationFn: async (
      command: { kind: 'save'; input: PartnerInput } | { kind: 'delete' },
    ): Promise<Partner | void> => {
      if (command.kind === 'save')
        return id ? partnersService.update(id, command.input) : partnersService.create(command.input);
      if (!id) throw new Error('Chưa chọn đối tác.');
      return partnersService.remove(id);
    },
    onSuccess: (partner) => {
      if (partner) cache.setQueryData(['partners', user?.id, 'detail', partner.id], partner);
      else if (id) cache.removeQueries({ queryKey: ['partners', user?.id, 'detail', id] });
      void cache.invalidateQueries({ queryKey: ['partners'] });
    },
  });
}

/** Sale đang hoạt động để chọn làm người phụ trách (chỉ người có `partner.assign`). */
export function useOwnerCandidates(enabled = true) {
  const { user, canAssign } = usePartnerAccess();
  return useQuery({
    queryKey: ['partners', user?.id, 'owner-candidates'],
    queryFn: () => partnersService.ownerCandidates(),
    enabled: !!user && canAssign && enabled && !USE_MOCK,
    staleTime: 60_000,
  });
}
export function useOwnerHistory(id?: number) {
  const { user, canAssign } = usePartnerAccess();
  return useQuery({
    queryKey: ['partners', user?.id, 'owner-history', id],
    queryFn: () => partnersService.ownerHistory(id!),
    enabled: !!user && !!id && canAssign && !USE_MOCK,
  });
}
/** Gán / chuyển sale phụ trách; làm mới chi tiết, danh sách, lịch sử và số mã của từng sale. */
export function useAssignOwner(id: number) {
  const cache = useQueryClient();
  const { user } = usePartnerAccess();
  return useMutation({
    mutationFn: (input: AssignOwnerInput) => partnersService.assignOwner(id, input),
    onSuccess: (partner) => {
      cache.setQueryData(['partners', user?.id, 'detail', partner.id], partner);
      void cache.invalidateQueries({ queryKey: ['partners'] });
    },
  });
}

/** Chuyển toàn bộ mã khách của một sale (sale nghỉ việc); làm mới đối tác và Việc của tôi. */
export function useBulkTransferOwner() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (input: BulkTransferInput) => partnersService.bulkTransfer(input),
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: ['partners'] });
      void cache.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
