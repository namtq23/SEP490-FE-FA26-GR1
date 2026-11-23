import { useQuery } from '@tanstack/react-query';
import { getSendCheck } from '../services/quotation-send-check.api';

/**
 * Kiểm tra trước khi gửi (UC-Q03). Nằm dưới khoá `['quotation-pricing', id]` nên tự làm mới sau mỗi
 * thao tác ghi qua `useApiQuotation`; luôn tải lại khi mở hộp để không dùng kết quả cũ.
 */
export function useSendCheck(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['quotation-pricing', id, 'send-check'],
    queryFn: () => getSendCheck(id),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
