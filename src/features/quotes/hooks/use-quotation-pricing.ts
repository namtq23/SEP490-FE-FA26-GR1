import { useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import {
  getPaxTierPricing,
  getPricingCalendar,
  getQuotationPricing,
  previewQuotationPricing,
  type PricingPreviewInput,
} from '../services/quotation-pricing.api';

/** Chuỗi giá theo quy tắc (BE). Làm mới sau mỗi thao tác ghi qua `useApiQuotation`. */
export function useQuotationPricing(id: string) {
  return useQuery({
    queryKey: ['quotation-pricing', id],
    queryFn: () => getQuotationPricing(id),
    staleTime: 30_000,
  });
}

/** Tính thử (không ghi) khi Sale đang chỉnh header; gọi sau 400 ms ngừng gõ. */
export function usePricingPreview(id: string, input: PricingPreviewInput | null) {
  const debounced = useDebouncedValue(input, 400);
  return useQuery({
    queryKey: ['quotation-pricing', id, 'preview', debounced],
    queryFn: () => previewQuotationPricing(id, debounced!),
    enabled: !!debounced,
    staleTime: 10_000,
    placeholderData: (prev) => prev,
  });
}

/** Giá theo bậc khách (BE chạy lại quy tắc theo cỡ đoàn từng bậc). Làm mới cùng `['quotation-pricing', id]`. */
export function usePaxTierPricing(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['quotation-pricing', id, 'pax-tiers'],
    queryFn: () => getPaxTierPricing(id),
    enabled,
    staleTime: 30_000,
  });
}

export function usePricingCalendar(id: string, startDates: string[] | null) {
  return useQuery({
    queryKey: ['quotation-pricing', id, 'calendar', startDates],
    queryFn: () => getPricingCalendar(id, startDates!),
    enabled: !!startDates?.length,
    staleTime: 30_000,
  });
}
