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

export const useRateSearch = (query: RateQuery, enabled = true) =>
  useQuery({ queryKey: rateKeys.search(query), queryFn: () => rateService.search(query), enabled });

export const useRateEntries = (cellIds: Id[], useDate?: string) =>
  useQuery({
    queryKey: rateKeys.entries(cellIds, useDate),
    queryFn: () => rateService.getEntries(cellIds, useDate),
    enabled: cellIds.length > 0,
  });

/** Mọi ô của các mục dịch vụ (bảng so sánh, xem nhanh). */
export const useItemRates = (serviceItemIds: Id[], useDate: string) =>
  useQuery({
    queryKey: rateKeys.items(serviceItemIds, useDate),
    queryFn: () => rateService.itemRates(serviceItemIds, useDate),
    enabled: serviceItemIds.length > 0,
  });

export const useRateVersions = (supplierId: Id | undefined) =>
  useQuery({
    queryKey: rateKeys.versions(supplierId ?? ''),
    queryFn: () => rateService.versions(supplierId ?? ''),
    enabled: !!supplierId,
  });
