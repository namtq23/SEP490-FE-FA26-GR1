import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { generateCostEstimate, getCostEstimate, listCostEstimates } from '../services/cost-estimate.api';
import { quoteKeys } from './use-quotes';

const keys = {
  list: (quotationId: string) => ['cost-estimates', quotationId] as const,
  detail: (quotationId: string, estimateId: number) => ['cost-estimates', quotationId, estimateId] as const,
};

/** Dự toán của một báo giá (thường 0 hoặc 1: dự toán là bản chốt, lập một lần). */
export function useCostEstimates(quotationId: string, enabled = true) {
  return useQuery({
    queryKey: keys.list(quotationId),
    queryFn: () => listCostEstimates(quotationId),
    enabled,
  });
}

export function useCostEstimate(quotationId: string, estimateId: number | undefined) {
  return useQuery({
    queryKey: keys.detail(quotationId, estimateId ?? 0),
    queryFn: () => getCostEstimate(quotationId, estimateId!),
    enabled: !!estimateId,
    staleTime: Infinity, // bản chốt — không đổi sau khi lập
  });
}

export function useGenerateCostEstimate(quotationId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => generateCostEstimate(quotationId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.list(quotationId) });
      // Báo giá có dự toán thì bị khoá: làm mới chi tiết để màn báo giá phản ánh.
      void client.invalidateQueries({ queryKey: quoteKeys.detail(quotationId) });
    },
  });
}
