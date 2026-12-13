import { listPendingApprovalQuotations } from '@/features/quotes/services/quotation-approval.api';
import type { Id } from '@/types/common';
import type { SalesHeadWork } from './dashboard.types';

/**
 * Trưởng BP Thị trường: BE chưa có `/me/work` cho vai trò này — ghép từ báo giá chờ duyệt
 * (`quotation.approve`), bỏ báo giá do chính người duyệt tạo.
 */
export async function salesHeadWorkFromApi(userId: Id): Promise<SalesHeadWork> {
  const pending = await listPendingApprovalQuotations();
  const toApprove = pending.filter((q) => String(q.createdBy) !== String(userId)).length;
  return {
    role: 'sales_head',
    subtitle: 'Bộ phận Thị trường',
    kpis: [{ key: 'to-approve', label: 'Báo giá chờ duyệt', value: toApprove, format: 'count', link: '/quotes' }],
  };
}
