import { USE_MOCK } from '@/lib/config';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { authKeys } from '@/features/auth/hooks/auth-keys';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { canApproveQuotation, canSendQuotationDirect } from '@/lib/permissions';
import type { Id } from '@/types/common';
import {
  getQuotationApprovalHistory,
  listMyApprovalUpdates,
  listPendingApprovalQuotations,
} from '../services/quotation-approval.api';
import { quoteKeys } from './use-quotes';

export const approvalHistoryKey = (id: Id) => [...quoteKeys.all, 'approval', id] as const;

/** Lịch sử duyệt, mới nhất trước. */
export const useQuotationApprovalHistory = (id: Id, enabled = true) =>
  useQuery({
    queryKey: approvalHistoryKey(id),
    queryFn: () => getQuotationApprovalHistory(id),
    enabled: !!id && enabled,
  });

/**
 * Quyền gửi thẳng / duyệt của người đang đăng nhập. Quản trị đổi quyền thì có hiệu lực ngay ở BE;
 * ở đây tải lại phiên (`/auth/me`) khi mở báo giá và khi quay lại tab để nút + banner khớp quyền mới.
 */
export function useQuotationApprovalRights(quotationId?: Id) {
  const { user, codes } = usePermissions();
  const client = useQueryClient();
  useEffect(() => {
    const refresh = () => void client.invalidateQueries({ queryKey: authKeys.session });
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [client, quotationId]);
  return {
    canSendDirect: canSendQuotationDirect(user, codes),
    canApprove: canApproveQuotation(user, codes),
    userId: user?.id,
  };
}

/** Báo giá đang chờ duyệt (cho Trưởng BP Thị trường); làm mới cùng danh sách báo giá. */
export const usePendingApprovalQuotations = (enabled: boolean) =>
  useQuery({
    queryKey: [...quoteKeys.all, 'list', 'pending-approval'],
    queryFn: listPendingApprovalQuotations,
    enabled,
    // Cùng nhịp với chuông thông báo.
    refetchInterval: 60_000,
  });

/** Bản nháp của tôi đã được duyệt hoặc bị trả về — số trên mục menu Báo giá của Sale. */
export const useMyApprovalUpdates = (enabled: boolean) =>
  useQuery({
    queryKey: [...quoteKeys.all, 'list', 'my-approval-updates'],
    queryFn: listMyApprovalUpdates,
    enabled,
    refetchInterval: 60_000,
  });

/**
 * Báo giá chờ Trưởng BP Thị trường duyệt (duyệt báo giá tùy chọn): chỉ người có quyền `quotation.approve`, bỏ báo giá
 * do chính họ tạo. `enabled` = false thì không gọi API (Quản lý, Sale, chế độ demo).
 */
export function usePendingQuoteApprovals() {
  const { user, codes } = usePermissions();
  const enabled = !USE_MOCK && canApproveQuotation(user, codes);
  const queue = usePendingApprovalQuotations(enabled);
  const rows = (queue.data ?? []).filter((q) => String(q.createdBy) !== String(user?.id));
  return { enabled, rows, isLoading: queue.isLoading, error: queue.isError ? queue.error : null };
}
