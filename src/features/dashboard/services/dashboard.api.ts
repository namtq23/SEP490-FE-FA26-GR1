import { httpClient } from '@/lib/http-client';
import type { DashboardService } from './dashboard.service';
import type { AdminWork, ManagerWork } from './dashboard.types';
import { authApi } from '@/features/auth/services/auth.api';
import type { User } from '@/features/admin/services/user.types';
import { adminApi } from '@/features/admin/services/admin.api';
import { approvalApi } from '@/features/approvals/services/approval.api';
import { toursService } from '@/features/tours/services/tours.api';
import { partnersService } from '@/features/partners/services/partners.api';
import { priceSheetApi } from '@/features/price-sheets/services/price-sheet.api';
import { today } from '@/lib/clock';
import { DEPARTMENT_LABELS } from '@/lib/labels';
import { adminWork } from '../utils/admin-work';
import { managerKpis } from '../utils/dept-kpis';
import { approvalQueueItems } from '../utils/manager-work';
import { headWorkFromApi } from './head-work.api';
import { sellerWorkFromApi } from './seller-work.api';
import { staffWorkFromApi } from './staff-work.api';
import { salesHeadWorkFromApi } from './sales-head-work.api';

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

/** Mọi người dùng (BE giới hạn 100/trang; công ty nhỏ nên tối đa vài trang). */
async function allUsers(): Promise<User[]> {
  const first = await adminApi.listUsers({ page: 1, pageSize: 100 });
  const pages = Math.min(first.meta.totalPages, 10);
  const rest = await Promise.all(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, i) =>
      adminApi.listUsers({ page: i + 2, pageSize: 100 }),
    ),
  );
  return [first, ...rest].flatMap((p) => p.data);
}

/** Quản trị: BE chưa có `/me/work` → ghép từ `/users`, tour đang mở (`/tours?status=ACTIVE`) và tổng đối tác (`/partners`). */
async function adminWorkFromApi(): Promise<AdminWork> {
  const [users, tours, partners] = await Promise.all([
    allUsers(),
    toursService.list({ page: 1, pageSize: 100, status: 'ACTIVE' }),
    // Chỉ cần tổng số; lỗi (vd thiếu quyền) thì thẻ hiện "—", không làm hỏng cả màn.
    partnersService.list({ page: 1, pageSize: 1 }).then(
      (p) => p.meta.total,
      () => null,
    ),
  ]);
  return adminWork({ users, tours: tours.data, day: today(), partnerCount: partners });
}

export const dashboardApi: DashboardService = {
  async myWork(period, pages) {
    const session = await authApi.getSession();
    if (!session) throw new Error('Phiên đăng nhập đã hết — đăng nhập lại');
    if (session.user.role === 'manager') return managerWork(session.user);
    if (session.user.role === 'admin') return adminWorkFromApi();
    if (session.user.role === 'staff') return staffWorkFromApi(session.user);
    if (session.user.role === 'department_head') return headWorkFromApi(period ?? 'month');
    // /me/work chỉ dành cho Sale: Trưởng BP Thị trường ghép từ duyệt báo giá + phân bổ mã khách.
    if (session.user.role === 'sales_head') return salesHeadWorkFromApi(session.user.id);
    if (session.user.role !== 'seller') return httpClient.get('/me/work', { period });
    return sellerWorkFromApi(pages);
  },
};
