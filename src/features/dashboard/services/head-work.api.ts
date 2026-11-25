import { today } from '@/lib/clock';
import type { ReportPeriod } from '@/features/reports/services/report.types';
import { reportService } from '@/features/reports/services/report.service';
import { priceSheetApi } from '@/features/price-sheets/services/price-sheet.api';
import { coverageView, nextSeason, pendingByDepartment } from '../utils/head-work';
import { headKpisFromReport } from '../utils/work-kpis';
import type { HeadWork } from './dashboard.types';

/**
 * Tổng quản: BE chưa có `/me/work` theo vai trò này (endpoint cũ chỉ dành cho Sale, báo giá, và
 * schema `.strict()` còn từ chối cả `period`) — ghép từ `/reports/dashboard` (để trống
 * `serviceTypes` = toàn công ty, đúng phạm vi) và `/price-sheets` cho hàng đợi Chờ duyệt theo bộ
 * phận. Không dùng `/approvals` (cần `price_sheet.approve`, Tổng quản chỉ có `price_sheet.view`).
 * Quy tắc dùng chung Chờ duyệt để trống: BE chưa có endpoint liệt kê quy tắc dùng chung.
 */
export async function headWorkFromApi(period: ReportPeriod): Promise<HeadWork> {
  const day = today();
  const [dashboard, sheetRows] = await Promise.all([
    reportService.dashboard({ period, anchorDate: day }),
    priceSheetApi.list({}),
  ]);

  const season = nextSeason(dashboard.coverage.seasons, day) ?? dashboard.coverageSeason ?? undefined;
  const coverage = season
    ? coverageView(dashboard.coverage.cells, season, dashboard.coverage.regions, 'mọi bộ phận')
    : null;

  const pending = sheetRows.filter((r) => r.origin !== 'direct' && r.sheet.status === 'pending');

  return {
    role: 'department_head',
    subtitle: 'toàn công ty',
    periodLabel: dashboard.periodLabel,
    // BE trả nhãn "11/26" và lãi gộp 0% cho tháng rỗng — đổi lại đúng định dạng của HeadWork.
    kpis: headKpisFromReport(dashboard.current, dashboard.previous, coverage, period, day),
    monthly: dashboard.monthly.map((m) => {
      const [, mm] = m.month.split('-');
      return {
        month: m.month,
        label: `T${Number(mm)}/${m.month.slice(0, 4)}`,
        revenueUsd: m.revenueUsd,
        marginPct: m.revenueUsd > 0 ? m.marginPct : null,
      };
    }),
    marginFloorPct: dashboard.marginFloorPct,
    coverage,
    pendingByDept: pendingByDepartment(pending.map((r) => ({ serviceType: r.sheet.serviceType }))),
    sharedRules: [],
  };
}
