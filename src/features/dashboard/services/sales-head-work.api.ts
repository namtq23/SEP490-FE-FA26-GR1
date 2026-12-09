import { partnersService } from '@/features/partners/services/partners.api';
import { listPendingApprovalQuotations } from '@/features/quotes/services/quotation-approval.api';
import type { Id } from '@/types/common';
import type { SalesHeadWork } from './dashboard.types';

/**
 * Trưởng BP Thị trường: BE chưa có `/me/work` cho vai trò này — ghép từ báo giá chờ duyệt
 * (`quotation.approve`), danh sách Sale kèm số mã khách (`/partners/owner/candidates`) và số mã khách
 * chưa phân công (`/partners?owner=unassigned`, chỉ cần `meta.total`).
 */
export async function salesHeadWorkFromApi(userId: Id): Promise<SalesHeadWork> {
  const [pending, sales, unassigned] = await Promise.all([
    listPendingApprovalQuotations(),
    partnersService.ownerCandidates(),
    partnersService.list({ owner: 'unassigned', page: 1, pageSize: 1 }),
  ]);
  const toApprove = pending.filter((q) => String(q.createdBy) !== String(userId)).length;
  const unassignedCount = unassigned.meta.total;
  const assigned = sales.reduce((sum, s) => sum + s.partnerCount, 0);
  return {
    role: 'sales_head',
    subtitle: 'Bộ phận Thị trường',
    unassignedCount,
    sales: [...sales].sort((a, b) => b.partnerCount - a.partnerCount || a.fullName.localeCompare(b.fullName)),
    kpis: [
      { key: 'to-approve', label: 'Báo giá chờ duyệt', value: toApprove, format: 'count', link: '/quotes' },
      {
        key: 'unassigned',
        label: 'Mã khách chưa phân công',
        value: unassignedCount,
        format: 'count',
        link: '/partners?owner=unassigned',
      },
      {
        key: 'assigned',
        label: 'Mã khách đã phân công',
        value: assigned,
        format: 'count',
        link: '/partners',
      },
      { key: 'sales', label: 'Sale đang hoạt động', value: sales.length, format: 'count' },
    ],
  };
}
