import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import type { Department, ISODate, ServiceType } from '@/types/common';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { CoverageCell } from '@/features/reports/services/report.types';
import type { Region, Season } from '@/features/settings/services/catalog.types';
import type { CoverageView, DeptQueueCount, MonthlyPoint, TaskItem } from '../services/dashboard.types';
import { whenText } from './task-helpers';

/** Mục tiêu độ phủ bảng giá theo mùa (S03/S05 — đường nét đứt gold). */
export const COVERAGE_TARGET_PCT = 90;

const DEPARTMENTS: Department[] = ['accommodation', 'vehicle_visa', 'restaurant_attraction'];

/** Số bảng Chờ duyệt theo bộ phận (đủ 3 bộ phận, kể cả 0) → hàng đợi lọc sẵn bộ phận. */
export function pendingByDepartment(pending: { serviceType: ServiceType }[]): DeptQueueCount[] {
  return DEPARTMENTS.map((department) => ({
    department,
    label: DEPARTMENT_LABELS[department],
    count: pending.filter((s) => departmentOfServiceType(s.serviceType) === department).length,
    link: `/approvals?dept=${department}`,
  }));
}

/** yyyy-MM của tháng chứa `day`, lùi `back` tháng. */
function monthKey(day: ISODate, back: number): string {
  const [y, m] = day.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 - back, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Doanh thu & lãi gộp % theo tháng (báo giá Đã xác nhận, số chốt), `count` tháng tới tháng của `day`. */
export function monthlySeries(
  quotes: Pick<Quotation, 'status' | 'confirmedAt' | 'supersededById' | 'totalsSnapshot'>[],
  day: ISODate,
  count = 6,
): MonthlyPoint[] {
  return Array.from({ length: count }, (_, i) => monthKey(day, count - 1 - i)).map((month) => {
    const confirmed = quotes.filter(
      (q) => q.status === 'confirmed' && !q.supersededById && q.confirmedAt?.slice(0, 7) === month,
    );
    const revenueUsd = confirmed.reduce((s, q) => s + (q.totalsSnapshot?.totalRevenueUsd ?? 0), 0);
    const marginUsd = confirmed.reduce((s, q) => s + (q.totalsSnapshot?.grossMarginUsd ?? 0), 0);
    const [y, m] = month.split('-');
    return {
      month,
      label: `T${Number(m)}/${y}`,
      revenueUsd,
      marginPct: revenueUsd > 0 ? (marginUsd / revenueUsd) * 100 : null,
    };
  });
}

/** Lưới độ phủ của một mùa → khung "Độ phủ giá theo khu vực" (bỏ khu vực không có NCC). */
export function coverageView(
  cells: CoverageCell[],
  season: Pick<Season, 'id' | 'name'>,
  regions: Pick<Region, 'id' | 'name'>[],
  scopeLabel: string,
): CoverageView {
  const rows = regions
    .map((r) => {
      const cell = cells.find((c) => c.regionId === r.id && c.seasonId === season.id);
      return {
        regionId: r.id,
        regionName: r.name,
        approved: cell?.suppliersApproved ?? 0,
        total: cell?.suppliersTotal ?? 0,
        pct: cell?.pct ?? 0,
      };
    })
    .filter((r) => r.total > 0);
  const approved = rows.reduce((s, r) => s + r.approved, 0);
  const total = rows.reduce((s, r) => s + r.total, 0);
  return {
    seasonId: season.id,
    seasonName: season.name,
    scopeLabel,
    targetPct: COVERAGE_TARGET_PCT,
    rows,
    approved,
    total,
    pct: total ? (approved / total) * 100 : 0,
  };
}

/** Mùa kế tiếp (bắt đầu sau `day`), dùng cho "Độ phủ giá mùa kế" của Tổng quản. */
export function nextSeason<S extends Pick<Season, 'startDate'>>(seasons: S[], day: ISODate): S | undefined {
  return [...seasons]
    .filter((s) => s.startDate > day)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
}

/** Quy tắc dùng chung Chờ duyệt → thẻ "Chờ bạn duyệt" của Tổng quản. */
export function headSharedRuleItems(
  rules: { id: string; name: string; proposerName: string; proposedAt?: string }[],
  day: ISODate,
): TaskItem[] {
  return rules.map((r) => ({
    id: `shr-${r.id}`,
    kind: 'shared_rule_pending',
    title: `Quy tắc dùng chung: ${r.name}`,
    status: { entity: 'sharedRule', status: 'pending' },
    reason: `${r.proposerName} đề xuất${r.proposedAt ? ` · ${whenText(r.proposedAt, day)}` : ''}`,
    urgency: 'warning',
    action: { label: 'Xem & duyệt', to: `/rules/shared?rule=${r.id}` },
    at: r.proposedAt,
  }));
}
