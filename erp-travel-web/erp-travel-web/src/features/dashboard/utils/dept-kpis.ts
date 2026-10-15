import type { Id, ISODate, ISODateTime } from '@/types/common';
import { formatWaiting } from '@/features/approvals/utils/review';
import type { PriceSheetStatus } from '@/features/price-sheets/services/price-sheet.types';
import { periodRange, previousAnchor, type PeriodRange } from '@/features/reports/utils/report-metrics';
import type { CoverageView, WorkKpi } from '../services/dashboard.types';
import { coverageKpi, inRange, periodNoun } from './work-kpis';

/** KPI theo bộ phận: Nhân viên giá (S03) và Quản lý (S04). */

export interface DeptSheetKpiFact {
  status: PriceSheetStatus;
  createdBy: Id;
  submittedBy?: Id;
  submittedAt?: ISODateTime;
  approvedAt?: ISODateTime;
}

/** Nhân viên giá: đang làm · chờ duyệt · đã duyệt trong tháng · độ phủ mùa hiện tại (S03). */
export function staffKpis(
  sheets: DeptSheetKpiFact[],
  userId: Id,
  coverage: CoverageView | null,
  day: ISODate,
): WorkKpi[] {
  const cur = periodRange('month', day);
  const prev = periodRange('month', previousAnchor('month', day));
  const approvedIn = (r: PeriodRange) =>
    sheets.filter((s) => s.approvedAt && inRange(s.approvedAt, r)).length;
  const mine = (s: DeptSheetKpiFact) => s.createdBy === userId || s.submittedBy === userId;
  return [
    {
      key: 'working',
      label: 'Đang làm',
      value: sheets.filter((s) => (s.status === 'draft' || s.status === 'returned') && mine(s)).length,
      format: 'count',
      suffix: 'bảng giá',
      link: '/price-sheets?status=draft',
    },
    {
      key: 'pending',
      label: 'Chờ duyệt',
      value: sheets.filter((s) => s.status === 'pending').length,
      format: 'count',
      suffix: 'bảng giá',
      link: '/price-sheets?status=pending',
    },
    {
      key: 'approved',
      label: `Đã duyệt ${periodNoun('month', day)}`,
      value: approvedIn(cur),
      previous: approvedIn(prev),
      format: 'count',
      suffix: 'bảng giá',
      link: '/price-sheets?status=approved',
    },
    coverageKpi(
      coverage,
      `mục tiêu ${coverage?.targetPct ?? 90}%`,
      coverage ? `/price-sheets?season=${coverage.seasonId}` : undefined,
    ),
  ];
}

/** Giờ trung bình từ gửi tới duyệt của các bảng được duyệt trong kỳ; null nếu không có. */
export function averageApprovalHours(
  sheets: Pick<DeptSheetKpiFact, 'submittedAt' | 'approvedAt'>[],
  range: Pick<PeriodRange, 'from' | 'to'>,
): number | null {
  const spans = sheets
    .filter((s) => s.submittedAt && s.approvedAt && inRange(s.approvedAt, range))
    .map((s) => (new Date(s.approvedAt!).getTime() - new Date(s.submittedAt!).getTime()) / 3_600_000);
  return spans.length ? spans.reduce((a, b) => a + b, 0) / spans.length : null;
}

/** Quản lý: chờ duyệt · thời gian duyệt TB · HĐ sắp hết hạn · độ phủ bộ phận (S04). */
export function managerKpis(input: {
  sheets: DeptSheetKpiFact[];
  expiringCount: number;
  coverage: CoverageView | null;
  departmentLabel: string;
  expiringLink: string;
  day: ISODate;
  nowMs: number;
}): WorkKpi[] {
  const { sheets, day } = input;
  const pending = sheets
    .filter((s) => s.status === 'pending')
    .sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''));
  const cur = averageApprovalHours(sheets, periodRange('month', day));
  const prevAnchor = previousAnchor('month', day);
  return [
    {
      key: 'pending',
      label: 'Chờ duyệt',
      value: pending.length,
      format: 'count',
      note: pending.length
        ? `cũ nhất ${formatWaiting(pending[0].submittedAt, input.nowMs)}`
        : 'Hàng đợi trống',
      link: '/approvals',
    },
    {
      key: 'approval-time',
      label: 'Thời gian duyệt TB',
      value: cur,
      previous: averageApprovalHours(sheets, periodRange('month', prevAnchor)),
      format: 'hours',
      better: 'down',
      note: cur === null ? `Chưa duyệt bảng nào trong ${periodNoun('month', day)}` : undefined,
      link: '/approvals',
    },
    {
      key: 'expiring',
      label: 'HĐ sắp hết hạn',
      value: input.expiringCount,
      format: 'count',
      note: '≤ 30 ngày',
      link: input.expiringLink,
    },
    coverageKpi(input.coverage, input.departmentLabel, '/reports?metric=coverage&period=month'),
  ];
}
