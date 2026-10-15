import { describe, expect, it } from 'vitest';
import { coverageView, monthlySeries, nextSeason, pendingByDepartment } from './head-work';
import { sortTasks } from './task-helpers';

const DAY = '2026-10-06';

const SEASONS = [
  { id: 'td25', name: 'Thu–Đông 2025', startDate: '2025-10-01', endDate: '2025-12-19' },
  { id: 'td26', name: 'Thu–Đông 2026', startDate: '2026-10-01', endDate: '2026-12-19' },
  { id: 'tet27', name: 'Cao điểm Noel–Tết 2027', startDate: '2026-12-20', endDate: '2027-02-15' },
  { id: 'xuan27', name: 'Xuân 2027', startDate: '2027-02-16', endDate: '2027-04-30' },
];

describe('Việc của tôi — Tổng quản', () => {
  it('doanh thu & lãi gộp theo tháng (6 tháng tới tháng hiện tại)', () => {
    const snap = (revenue: number, margin: number) => ({
      totalCostUsd: revenue - margin,
      totalRevenueUsd: revenue,
      grossMarginUsd: margin,
      marginPct: 0,
      pricePerPaxUsd: 0,
      singleSupplementPerPaxUsd: 0,
      capturedAt: '',
    });
    const points = monthlySeries(
      [
        { status: 'confirmed', confirmedAt: '2026-09-15T03:00:00Z', totalsSnapshot: snap(10_000, 1_400) },
        { status: 'confirmed', confirmedAt: '2026-09-28T03:00:00Z', totalsSnapshot: snap(10_000, 1_200) },
        { status: 'sent', confirmedAt: undefined, totalsSnapshot: snap(5_000, 500) },
      ],
      DAY,
    );
    expect(points.map((p) => p.label)).toEqual([
      'T5/2026',
      'T6/2026',
      'T7/2026',
      'T8/2026',
      'T9/2026',
      'T10/2026',
    ]);
    expect(points[4]).toMatchObject({ revenueUsd: 20_000, marginPct: 13 });
    expect(points[5]).toMatchObject({ revenueUsd: 0, marginPct: null });
  });

  it('bảng chờ duyệt theo bộ phận (đủ 3) và độ phủ mùa kế', () => {
    const counts = pendingByDepartment([
      { serviceType: 'hotel' },
      { serviceType: 'vehicle' },
      { serviceType: 'hotel' },
    ]);
    expect(counts.map((c) => [c.label, c.count, c.link])).toEqual([
      ['Lưu trú', 2, '/approvals?dept=accommodation'],
      ['Xe–Visa', 1, '/approvals?dept=vehicle_visa'],
      ['Nhà hàng–Cảnh điểm', 0, '/approvals?dept=restaurant_attraction'],
    ]);
    expect(nextSeason(SEASONS, DAY)?.id).toBe('tet27');
    const view = coverageView(
      [
        { regionId: 'hn', seasonId: 'tet27', suppliersTotal: 4, suppliersApproved: 3, pct: 75 },
        { regionId: 'dn', seasonId: 'tet27', suppliersTotal: 5, suppliersApproved: 5, pct: 100 },
        { regionId: 'sp', seasonId: 'tet27', suppliersTotal: 0, suppliersApproved: 0, pct: 0 },
      ],
      SEASONS[2],
      [
        { id: 'hn', name: 'Hà Nội' },
        { id: 'dn', name: 'Đà Nẵng' },
        { id: 'sp', name: 'Sapa' },
      ],
      'mọi bộ phận',
    );
    expect(view).toMatchObject({ approved: 8, total: 9, targetPct: 90 });
    expect(view.rows.map((r) => r.regionName)).toEqual(['Hà Nội', 'Đà Nẵng']);
  });

  it('sắp thẻ: đỏ → gold → thường, cùng mức thì cũ trước', () => {
    const t = (id: string, urgency: 'danger' | 'warning' | 'normal', at: string) => ({
      id,
      urgency,
      at,
      kind: 'quote_draft' as const,
      title: id,
      reason: '',
      action: { label: '', to: '' },
    });
    expect(
      sortTasks([
        t('a', 'normal', '1'),
        t('b', 'warning', '2'),
        t('c', 'warning', '1'),
        t('d', 'danger', '9'),
      ]).map((x) => x.id),
    ).toEqual(['d', 'c', 'b', 'a']);
  });
});
