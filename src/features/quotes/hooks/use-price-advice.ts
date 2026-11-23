import { useMutation, useQuery } from '@tanstack/react-query';
import {
  getPriceSuggestions,
  solvePriceTarget,
  type PriceTargetInput,
} from '../services/quotation-price-advice.api';

/**
 * Gợi ý ngưỡng (thêm khách / dời ngày). Nằm dưới khoá `['quotation-pricing', id]` nên tự làm mới
 * sau mỗi thao tác ghi; chỉ tải khi mở.
 */
export function usePriceSuggestions(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['quotation-pricing', id, 'suggestions'],
    queryFn: () => getPriceSuggestions(id),
    enabled,
    staleTime: 30_000,
  });
}

/** Tính ngược markup từ giá mục tiêu: là phép tính (POST) nhưng không ghi gì nên dùng mutation chỉ để gọi theo yêu cầu. */
export function usePriceTarget(id: string) {
  return useMutation({ mutationFn: (input: PriceTargetInput) => solvePriceTarget(id, input) });
}
