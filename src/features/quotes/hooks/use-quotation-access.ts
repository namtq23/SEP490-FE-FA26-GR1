import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import {
  listCollaboratorCandidates,
  listQuotationCollaborators,
  setQuotationCollaborators,
} from '../services/quotation-collaborators.api';
import { quoteKeys } from './use-quotes';

const collaboratorKeys = {
  list: (id: string) => [...quoteKeys.all, 'collaborators', id] as const,
  candidates: () => [...quoteKeys.all, 'collaborator-candidates'] as const,
};

/** Chỉ báo giá thật (có apiDetail) mới có người cùng sửa; báo giá mẫu/mock thì danh sách rỗng. */
export const useQuotationCollaborators = (id: string | undefined, enabled = true) =>
  useQuery({
    queryKey: collaboratorKeys.list(id ?? ''),
    queryFn: () => listQuotationCollaborators(id ?? ''),
    enabled: !!id && enabled,
  });

export const useCollaboratorCandidates = (enabled = true) =>
  useQuery({ queryKey: collaboratorKeys.candidates(), queryFn: listCollaboratorCandidates, enabled });

export function useSetQuotationCollaborators(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userIds: number[]) => setQuotationCollaborators(id, userIds),
    onSuccess: (rows) => {
      client.setQueryData(collaboratorKeys.list(id), rows);
      void client.invalidateQueries({ queryKey: quoteKeys.all, exact: false });
    },
  });
}

/**
 * Quyền trên một báo giá, khớp BE (issue #110):
 * - Người tạo + người được cấp: xem và thao tác (sửa, gửi, xác nhận, huỷ, phiên bản, dự toán).
 * - Chỉ người tạo: xoá nháp, cấp/thu hồi quyền.
 * - quotes.view_all (Quản lý/Tổng quản): chỉ xem. Tổng quản thấy cả nháp (BE lọc).
 * - Báo giá đã chốt: ai cũng xem được (dữ liệu cho AI), chỉ xem.
 */
export function useQuotationAccess(
  quote: { id: string; ownerId: string; status?: string; apiDetail?: unknown } | undefined,
) {
  const { can, user } = usePermissions();
  const isOwner = !!quote && !!user && quote.ownerId === user.id;
  const real = !!quote?.apiDetail;
  const collaborators = useQuotationCollaborators(quote?.id, real && !isOwner);
  const isCollaborator =
    !!user && (collaborators.data ?? []).some((c) => String(c.userId) === String(user.id));
  const canEdit = can('quotes.edit');
  return {
    isOwner,
    isCollaborator,
    /** Đang chờ biết mình có được cấp hay không — tránh hiện "Không có quyền" chớp nhoáng. */
    isLoading: real && !isOwner && collaborators.isLoading,
    canView: isOwner || isCollaborator || can('quotes.view_all') || quote?.status === 'confirmed',
    canManage: canEdit && (isOwner || isCollaborator),
    canShare: canEdit && isOwner && real,
  };
}
