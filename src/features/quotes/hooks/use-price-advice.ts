import { useQuery } from '@tanstack/react-query';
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

/**
 * Tính ngược markup từ giá mục tiêu (POST nhưng không ghi gì). Chỉ chạy khi đã bấm "Xem trước"
 * (`input` khác null). Nằm dưới khoá `['quotation-pricing', id]` nên sửa dòng ở bảng dưới
 * thì phương án xem trước tự tính lại, không giữ số cũ.
 */
export function usePriceTarget(id: string, input: PriceTargetInput | null) {
  return useQuery({
    queryKey: ['quotation-pricing', id, 'target', input],
    queryFn: () => solvePriceTarget(id, input!),
    enabled: input !== null,
    staleTime: 30_000,
  });
}
