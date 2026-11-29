import { usePermissions } from '@/features/auth/hooks/use-permissions';

/**
 * Quyền trên một báo giá, khớp BE (specs/truong-bp-sale, 29/11/2026):
 * - Sale chỉ tải được báo giá của mã khách mình đang phụ trách (BE trả 404 cho mọi báo giá khác, kể cả bản đã
 *   chốt) → với báo giá thật, tải được là được thao tác. Đã bỏ chia sẻ báo giá giữa các sale.
 * - quotes.view_all (Trưởng BP Thị trường, Quản lý, Tổng quản): chỉ xem.
 * - Báo giá mẫu / mock (không có apiDetail): vẫn theo người tạo.
 */
export function useQuotationAccess(
  quote: { id: string; ownerId: string; status?: string; apiDetail?: unknown } | undefined,
) {
  const { can, user } = usePermissions();
  const isOwner = !!quote && !!user && quote.ownerId === user.id;
  const real = !!quote?.apiDetail;
  const canEdit = can('quotes.edit');
  const manages = real ? canEdit : isOwner;
  return {
    isOwner,
    isLoading: false,
    canView: manages || can('quotes.view_all'),
    canManage: canEdit && manages,
  };
}
