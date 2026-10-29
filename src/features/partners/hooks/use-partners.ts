import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { USE_MOCK } from '@/lib/config';
import { partnersService } from '../services/partners.api';
import type { Partner, PartnerInput, PartnerQuery } from '../services/partners.types';

export function usePartnerAccess() {
  const { can, user } = usePermissions();
  return { user, canWrite: can('quotes.edit') || can('admin.edit'), canDelete: can('admin.edit') };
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
