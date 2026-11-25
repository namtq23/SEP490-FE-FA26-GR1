import { describe, expect, it } from 'vitest';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import { averageApprovalHours, managerKpis, staffKpis } from './dept-kpis';
import type { ReportKpis } from '@/features/reports/services/report.types';
import { headKpis, headKpisFromReport, periodNoun, sellerKpis } from './work-kpis';

const DAY = '2026-10-06';
const snap = (revenue: number, margin: number) => ({
  totalCostUsd: revenue - margin,
  totalRevenueUsd: revenue,
  grossMarginUsd: margin,
  marginPct: 0,
  pricePerPaxUsd: 0,
  singleSupplementPerPaxUsd: 0,
  capturedAt: '',
});
const q = (over: Partial<Quotation>) =>
  ({ revision: 0, status: 'draft', createdAt: '2026-10-01T00:00:00Z', ...over }) as Quotation;

describe('KPI Việc của tôi', () => {
  it('nhãn kỳ', () => {
    expect(periodNoun('month', DAY)).toBe('tháng 10');
    expect(periodNoun('quarter', DAY)).toBe('quý 4');
    expect(periodNoun('year', DAY)).toBe('năm 2026');
  });

  it('Sale: báo giá tháng, đã xác nhận, tỷ lệ chốt (null khi chưa gửi), lãi gộp TB → danh sách lọc sẵn', () => {
    const kpis = sellerKpis(
      [
        q({ id: 'a' }),
        q({
          id: 'b',
          createdAt: '2026-09-02T00:00:00Z',
          status: 'confirmed',
          sentAt: '2026-09-04T00:00:00Z',
          confirmedAt: '2026-09-15T00:00:00Z',
          totalsSnapshot: snap(10_000, 1_420),
        }),
      ],
      DAY,
    );
    expect(kpis.map((k) => [k.label, k.value, k.previous ?? null])).toEqual([
      ['Báo giá tháng 10', 1, 1],
      ['Đã xác nhận', 0, 1],
      ['Tỷ lệ chốt', null, 100],
      ['Lãi gộp TB', null, expect.closeTo(14.2, 5)],
    ]);
    expect(kpis[1].link).toBe('/quotes?status=confirmed');
  });

  it('Nhân viên giá: đang làm của mình, chờ duyệt, đã duyệt trong tháng, độ phủ', () => {
    const kpis = staffKpis(
      [
        { status: 'draft', createdBy: 'u-lan' },
        { status: 'returned', createdBy: 'u-lan', submittedBy: 'u-lan' },
        { status: 'draft', createdBy: 'u-khoa' },
        { status: 'pending', createdBy: 'u-lan' },
        { status: 'approved', createdBy: 'u-lan', approvedAt: '2026-10-03T00:00:00Z' },
        { status: 'approved', createdBy: 'u-lan', approvedAt: '2026-09-10T00:00:00Z' },
      ],
      'u-lan',
      {
        seasonId: 'td26',
        seasonName: 'Thu–Đông 2026',
        scopeLabel: 'Lưu trú',
        targetPct: 90,
        rows: [],
        approved: 22,
        total: 27,
        pct: 81.48,
      },
      DAY,
    );
    expect(kpis.map((k) => [k.label, k.value])).toEqual([
      ['Đang làm', 2],
      ['Chờ duyệt', 1],
      ['Đã duyệt tháng 10', 1],
      ['Độ phủ Thu–Đông 2026', 81.48],
    ]);
    expect(kpis[3]).toMatchObject({ note: 'mục tiêu 90%', link: '/price-sheets?season=td26' });
  });

  it('Quản lý: thời gian duyệt TB theo giờ (giảm là tốt), HĐ sắp hết hạn lọc sẵn', () => {
    const sheets = [
      {
        status: 'approved' as const,
        createdBy: 'x',
        submittedAt: '2026-10-01T08:00:00Z',
        approvedAt: '2026-10-01T11:00:00Z',
      },
      {
        status: 'approved' as const,
        createdBy: 'x',
        submittedAt: '2026-10-02T08:00:00Z',
        approvedAt: '2026-10-02T09:24:00Z',
      },
      {
        status: 'approved' as const,
        createdBy: 'x',
        submittedAt: '2026-09-02T08:00:00Z',
        approvedAt: '2026-09-03T08:00:00Z',
      },
      { status: 'pending' as const, createdBy: 'x', submittedAt: '2026-10-05T08:00:00Z' },
    ];
    expect(averageApprovalHours(sheets, { from: '2026-10-01', to: '2026-10-31' })).toBeCloseTo(2.2, 5);
    const kpis = managerKpis({
      sheets,
      expiringCount: 2,
      coverage: null,
      departmentLabel: 'Lưu trú',
      expiringLink: '/suppliers?contract=expiring&type=hotel',
      day: DAY,
      nowMs: new Date('2026-10-06T08:00:00Z').getTime(),
    });
    expect(kpis[0]).toMatchObject({ value: 1, note: 'cũ nhất 1 ngày', link: '/approvals' });
    expect(kpis[1]).toMatchObject({ format: 'hours', better: 'down', previous: 24 });
    expect(kpis[2]).toMatchObject({ value: 2, link: '/suppliers?contract=expiring&type=hotel' });
    expect(kpis[3]).toMatchObject({ value: null, note: 'Lưu trú' });
  });

  it('Tổng quản: KPI theo kỳ, bấm → Báo cáo lọc sẵn chỉ số + kỳ', () => {
    const kpis = headKpis(
      [
        q({
          status: 'confirmed',
          sentAt: '2026-10-02T00:00:00Z',
          confirmedAt: '2026-10-04T00:00:00Z',
          totalsSnapshot: snap(186_400, 27_214),
        }),
      ],
      null,
      'quarter',
      DAY,
    );
    expect(kpis.map((k) => k.key)).toEqual(['quotes', 'close-rate', 'revenue', 'margin', 'coverage']);
    expect(kpis[0].label).toBe('Báo giá quý 4');
    expect(kpis[2]).toMatchObject({
      value: 186_400,
      format: 'usd',
      link: '/reports?metric=revenue&period=quarter',
    });
    expect(kpis[3].value).toBeCloseTo(14.6, 1);
  });

  it('Tổng quản (ghép từ /reports/dashboard): cùng 5 KPI, null khi kỳ rỗng', () => {
    const cur: ReportKpis = {
      quotesCount: 4,
      confirmedCount: 2,
      closeRatePct: 50,
      revenueUsd: 186_400,
      grossMarginUsd: 27_214,
      marginPct: 14.6,
      coveragePct: 80,
    };
    const prev: ReportKpis = { ...cur, quotesCount: 3, revenueUsd: 100_000, marginPct: 10 };
    const kpis = headKpisFromReport(cur, prev, null, 'quarter', DAY);
    expect(kpis.map((k) => k.key)).toEqual(['quotes', 'close-rate', 'revenue', 'margin', 'coverage']);
    expect(kpis[0]).toMatchObject({ label: 'Báo giá quý 4', value: 4, previous: 3 });
    expect(kpis[1]).toMatchObject({ value: 50, link: '/reports?metric=close-rate&period=quarter' });
    expect(kpis[2]).toMatchObject({ value: 186_400, format: 'usd' });
    expect(kpis[3]).toMatchObject({ value: 14.6 });

    const empty: ReportKpis = { ...cur, quotesCount: 0, revenueUsd: 0, marginPct: 0 };
    const emptyKpis = headKpisFromReport(empty, empty, null, 'month', DAY);
    expect(emptyKpis[1]).toMatchObject({ value: null, note: 'Chưa có báo giá nào trong kỳ' });
    expect(emptyKpis[3]).toMatchObject({ value: null, note: 'Chưa có báo giá xác nhận trong kỳ' });
  });
});
