import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import type { ServiceType } from '@/types/common';
import { buildSeed } from '@/mocks/seed';
import { mockStore } from '@/mocks/store';
import { quotationService } from '@/features/quotes/services/quotation.service';
import { markupAnalysis } from '@/features/rules/utils/markup-analysis';
import { reportService } from '../services/report.service';
import { buildDashboard, coverageSeasonFor } from './report-dashboard';
import { buildReportCsv } from './report-csv';
import { chartMonths } from './report-series';
import { periodRange } from './report-metrics';

const OCT = { period: 'month' as const, anchorDate: '2026-10-06' };

describe('Báo cáo tính từ kho mock dùng chung', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-thuha');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('xác nhận BG-2026-0138 làm KPI tháng 10, biểu đồ tháng và tỷ lệ chốt đổi theo', async () => {
    const before = await reportService.dashboard(OCT);
    const id = (await quotationService.list({})).find((r) => r.quote.code === 'BG-2026-0138')!.quote.id;
    // `confirm` ghi confirmedAt bằng đồng hồ thật → cố định ngày trong kỳ 10/2026 để test không phụ thuộc ngày chạy.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-06T03:00:00.000Z'));
    await quotationService.confirm(id);
    const after = await reportService.dashboard(OCT);

    expect(after.current.confirmedCount).toBe(before.current.confirmedCount + 1);
    expect(after.current.revenueUsd).toBeGreaterThan(before.current.revenueUsd);
    expect(after.current.closeRatePct).toBeGreaterThan(before.current.closeRatePct);
    const oct = after.monthly.find((m) => m.month === '2026-10')!;
    expect(oct.confirmedCount).toBe(1);
    expect(oct.revenueUsd).toBeCloseTo(after.current.revenueUsd, 2);
    expect(after.quotes.find((q) => q.id === id)).toMatchObject({ status: 'confirmed' });
    const eastAsia = after.markup.find((m) => m.segmentId === 'seg-east-asia')!;
    expect(eastAsia.quotesCount).toBe(1);
  });

  it('Quản lý: số theo bộ phận cộng lại bằng toàn công ty', () => {
    const db = buildSeed();
    const q3 = { period: 'quarter' as const, anchorDate: '2026-09-15' };
    const all = buildDashboard(db, q3).current;
    const groups: ServiceType[][] = [['hotel'], ['restaurant', 'attraction'], ['vehicle', 'visa']];
    const parts = groups.map((serviceTypes) => buildDashboard(db, { ...q3, serviceTypes }).current);
    const sum = (k: 'revenueUsd' | 'grossMarginUsd') => parts.reduce((s, p) => s + p[k], 0);
    expect(all.revenueUsd).toBeGreaterThan(0);
    expect(sum('revenueUsd')).toBeCloseTo(all.revenueUsd, 2);
    expect(sum('grossMarginUsd')).toBeCloseTo(all.grossMarginUsd, 2);
    expect(parts[0].revenueUsd).toBeLessThan(all.revenueUsd);
  });

  it('kỳ, tháng biểu đồ, mùa của thẻ độ phủ', () => {
    const db = buildSeed();
    expect(chartMonths('month', periodRange('month', '2026-10-06'))).toEqual([
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
    ]);
    expect(chartMonths('year', periodRange('year', '2026-10-06'))).toHaveLength(12);
    // Quý 3/2026 không có mùa nào chứa ngày neo → mùa kế tiếp (Thu–Đông 2026).
    expect(coverageSeasonFor(db.seasons, '2026-09-15', periodRange('quarter', '2026-09-15'))?.id).toBe(
      'ss-td26',
    );
  });

  it('xuất CSV: BOM, các khối chỉ số, dòng báo giá trong kỳ', () => {
    const db = buildSeed();
    const data = buildDashboard(db, { period: 'quarter', anchorDate: '2026-09-15' });
    const csv = buildReportCsv(data, 'Toàn công ty', {
      segment: (id) => db.segments.find((s) => s.id === id)?.name ?? id,
      user: (id) => db.users.find((u) => u.id === id)?.name ?? id,
      status: (s) => s,
    });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('Báo cáo,Quý 3/2026');
    expect(csv).toContain('Tỷ lệ chốt (%),75,');
    expect(csv).toContain('BG-2026-0131,Golden Route,Đông Á,Trần Thu Hà,confirmed');
    expect(csv).not.toContain('BG-2026-0142');
  });
});

describe('Phân tích markup: phân khúc × hạng sao × mùa', () => {
  it('nhóm báo giá đã xác nhận; thêm Đã gửi khi chọn nguồn "sent"', () => {
    const db = buildSeed();
    const confirmed = markupAnalysis({
      quotes: db.quotations,
      segments: db.segments,
      seasons: db.seasons,
      source: 'confirmed',
    });
    const sent = markupAnalysis({
      quotes: db.quotations,
      segments: db.segments,
      seasons: db.seasons,
      source: 'sent',
    });
    const count = (a: typeof confirmed) => a.bySegment.reduce((s, g) => s + g.quotesCount, 0);
    expect(count(confirmed)).toBe(3);
    expect(count(sent)).toBe(count(confirmed) + 1);
    const cell = confirmed.cells.find((c) => c.segmentId === 'seg-eu-us')!;
    expect(cell).toMatchObject({ starTierId: expect.any(String), seasonId: 'ss-td26', verdict: 'within' });
    expect(cell.quotes[0].code).toBe('BG-2026-0110');
    expect(confirmed.cells.reduce((s, c) => s + c.quotesCount, 0)).toBe(count(confirmed));
  });
});
