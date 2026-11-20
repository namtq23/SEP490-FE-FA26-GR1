import { useQuery } from '@tanstack/react-query';
import type { Id } from '@/types/common';
import { getQuotationStatusHistory } from '../services/quotation-status-history.api';
import { quoteKeys } from './use-quotes';

/** Lịch sử trạng thái kèm lý do; chỉ tải khi báo giá đã rời Nháp. */
export const useQuotationStatusHistory = (id: Id | undefined, enabled = true) =>
  useQuery({
    queryKey: quoteKeys.statusHistory(id ?? ''),
    queryFn: () => getQuotationStatusHistory(id ?? ''),
    enabled: !!id && enabled,
  });
