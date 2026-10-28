import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/use-auth';
import type { RateQuery } from '@/features/rates/services/rate.types';
import { quotationRepositoryPrices } from '../services/quotation-rates.api';

export function useApiQuotationRates(query: RateQuery, enabled: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['quotation-repository', user?.id, query],
    queryFn: () => quotationRepositoryPrices(query),
    enabled: enabled && !!user,
  });
}
