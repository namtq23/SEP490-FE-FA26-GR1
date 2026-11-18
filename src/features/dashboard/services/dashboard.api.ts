import { httpClient } from '@/lib/http-client';
import type { DashboardService } from './dashboard.service';
import type { ManagerWork } from './dashboard.types';
import { authApi } from '@/features/auth/services/auth.api';
import type { User } from '@/features/admin/services/user.types';
import { approvalApi } from '@/features/approvals/services/approval.api';
import { priceSheetApi } from '@/features/price-sheets/services/price-sheet.api';
import { listQuotationRows } from '@/features/quotes/services/quotation-list.api';
import { today } from '@/lib/clock';
import { DEPARTMENT_LABELS } from '@/lib/labels';
import { managerKpis } from '../utils/dept-kpis';
import { approvalQueueItems } from '../utils/manager-work';
import { departuresLink, sellerWork } from '../utils/seller-work';
import { sellerKpis } from '../utils/work-kpis';
import { tasksSubtitle } from '../utils/task-helpers';

/**
 * Quản lý: BE chưa có `/me/work`, nên ghép từ API sẵn có — hàng đợi duyệt (`/approvals`, BE đã giới hạn theo
 * bộ phận) và danh sách bảng giá (`/price-sheets`) cho chỉ số. Phiếu khảo sát, HĐ sắp hết hạn, quy tắc dùng chung
 * và markup chưa có API → để trống (các khối tự ẩn hoặc hiện trạng thái trống).
 */
async function managerWork(user: User): Promise<ManagerWork> {
  const day = today();
  const nowMs = Date.now();
  const [queue, sheets] = await Promise.all([approvalApi.queue({}), priceSheetApi.list({})]);
  const departmentLabel = user.department ? DEPARTMENT_LABELS[user.department] : 'mọi bộ phận';
  return {
    role: 'manager',
    subtitle: `Bộ phận ${departmentLabel}`,
    departmentLabel,
    // Bỏ KPI chưa có nguồn dữ liệu thật (HĐ sắp hết hạn, độ phủ giá) thay vì hiện 0 / "—" gây hiểu nhầm.
    kpis: managerKpis({
      sheets: sheets.filter((r) => r.origin !== 'direct').map((r) => r.sheet),
      expiringCount: 0,
      coverage: null,
      departmentLabel,
      expiringLink: '/suppliers',
      day,
      nowMs,
    }).filter((k) => k.key === 'pending' || k.key === 'approval-time'),
    queue: approvalQueueItems(
      queue.map((r) => ({
        id: r.sheet.id,
        supplierName: r.supplierName,
        seasonName: r.seasonName,
        cellTotal: r.progress.total,
        submitterName: r.submitterName,
        submittedAt: r.sheet.submittedAt,
        conflictCount: r.conflictCount,
      })),
      day,
      nowMs,
    ),
    reviews: [],
    expiring: [],
    sharedRules: [],
    markupAlerts: [],
  };
}

export const dashboardApi: DashboardService = {
  async myWork(period) {
    const session = await authApi.getSession();
    if (!session) throw new Error('Phiên đăng nhập đã hết — đăng nhập lại');
    if (session.user.role === 'manager') return managerWork(session.user);
    if (session.user.role !== 'seller') return httpClient.get('/me/work', { period });
    const rows = await listQuotationRows({ ownerId: session.user.id });
    const day = today();
    const quotes = rows.map((row) => row.quote);
    const { todo, departures } = sellerWork(
      rows.map(({ quote, pricePerPaxUsd }) => ({ ...quote, pricePerPaxUsd })),
      day,
    );
    return {
      role: 'seller',
      subtitle: tasksSubtitle(todo.length),
      kpis: sellerKpis(quotes, day),
      todo,
      departures,
      departuresLink: departuresLink(day),
    };
  },
};
