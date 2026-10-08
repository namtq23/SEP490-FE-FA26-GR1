import { describe, expect, it } from 'vitest';
import { buildSeed } from '@/mocks/seed';
import { coverageGrid, coveragePct, periodRange, previousAnchor, quoteKpis } from './report-metrics';

describe('Kỳ báo cáo', () => {
  it('tháng / quý / năm và kỳ trước', () => {
    expect(periodRange('month', '2026-10-06')).toEqual({
      from: '2026-10-01',
      to: '2026-10-31',
      label: 'Tháng 10/2026',
    });
    expect(periodRange('quarter', '2026-10-06')).toMatchObject({
      from: '2026-10-01',
      to: '2026-12-31',
      label: 'Quý 4/2026',
    });
    expect(periodRange('year', '2026-10-06')).toMatchObject({ from: '2026-01-01', to: '2026-12-31' });
    expect(previousAnchor('month', '2026-10-06')).toBe('2026-09-30');
  });
});

describe('KPI tính từ cùng kho mock', () => {
  const db = buildSeed();
  it('xác nhận một báo giá làm KPI tháng thay đổi', () => {
    const oct = periodRange('month', '2026-10-06');
    const before = quoteKpis(db.quotations, oct);
    const quotes = db.quotations.map((q) =>
      q.code === 'BG-2026-0138'
        ? { ...q, status: 'confirmed' as const, confirmedAt: '2026-10-08T03:00:00.000Z' }
        : q,
    );
    const after = quoteKpis(quotes, oct);
    expect(after.confirmedCount).toBe(before.confirmedCount + 1);
    expect(after.revenueUsd).toBeGreaterThan(before.revenueUsd);
  });

  it('độ phủ Đà Nẵng Thu–Đông 2026 < 100% khi Furama chưa có bảng', () => {
    const cells = coverageGrid({
      suppliers: db.suppliers,
      sheets: db.priceSheets,
      regions: db.regions,
      seasons: db.seasons,
      serviceTypes: ['hotel'],
    });
    const dn = cells.find((c) => c.regionId === 'rg-dn' && c.seasonId === 'ss-td26')!;
    expect(dn.suppliersApproved).toBe(dn.suppliersTotal - 1);
    expect(coveragePct(cells, 'ss-td26')).toBeGreaterThan(0);
  });
});
