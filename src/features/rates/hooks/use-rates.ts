import { useAuth } from '@/features/auth/hooks/use-auth';
import { editableServiceTypes } from '@/lib/permissions';
import { useQuery } from '@tanstack/react-query';
import type { Id } from '@/types/common';
import { rateService } from '../services/rate.service';
import type { RateQuery } from '../services/rate.types';

export const rateKeys = {
  all: ['rates'] as const,
  search: (query: RateQuery) => [...rateKeys.all, 'search', query] as const,
  entries: (cellIds: Id[], useDate?: string) => [...rateKeys.all, 'entries', cellIds, useDate ?? ''] as const,
  items: (serviceItemIds: Id[], useDate: string) =>
    [...rateKeys.all, 'items', serviceItemIds, useDate] as const,
  versions: (supplierId: Id) => [...rateKeys.all, 'versions', supplierId] as const,
};

export const useRateSearch = (query: RateQuery, enabled = true) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...rateKeys.search(query), user?.id, user?.role, user?.department],
    queryFn: async () => {
      const rows = await rateService.search(query);
      const allowed = user ? editableServiceTypes(user) : [];
      return allowed ? rows.filter((row) => allowed.includes(row.serviceType)) : rows;
    },
    enabled: enabled && !!user,
  });
};

export const useRateEntries = (cellIds: Id[], useDate?: string) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...rateKeys.entries(cellIds, useDate), user?.id, user?.role, user?.department],
    queryFn: () => rateService.getEntries(cellIds, useDate),
    enabled: cellIds.length > 0 && !!user,
  });
};

/** Mọi ô của các mục dịch vụ (bảng so sánh, xem nhanh). */
export const useItemRates = (serviceItemIds: Id[], useDate: string) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...rateKeys.items(serviceItemIds, useDate), user?.id, user?.role, user?.department],
    queryFn: () => rateService.itemRates(serviceItemIds, useDate),
    enabled: serviceItemIds.length > 0 && !!user,
  });
};

export const useRateVersions = (supplierId: Id | undefined) =>
  useQuery({
    queryKey: rateKeys.versions(supplierId ?? ''),
    queryFn: () => rateService.versions(supplierId ?? ''),
    enabled: !!supplierId,
  });
