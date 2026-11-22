import { useQuery } from '@tanstack/react-query';
import { listPricingEvents } from '../services/pricing-events.service';
import { RULE_EVENTS } from '../utils/rule-events';

/** Danh mục sự kiện; khi chưa tải xong (hoặc lỗi) dùng danh sách cố định để trình sửa vẫn chạy. */
export function usePricingEvents() {
  const query = useQuery({ queryKey: ['pricing-events'], queryFn: listPricingEvents, staleTime: 5 * 60_000 });
  return query.data ?? RULE_EVENTS;
}
