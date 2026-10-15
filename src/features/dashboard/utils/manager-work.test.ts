import { describe, expect, it } from 'vitest';
import { approvalQueueItems, expiringContracts, markupAlerts, sharedRuleRows } from './manager-work';

const DAY = '2026-10-06';

describe('Việc của tôi — Quản lý', () => {
  const now = new Date('2026-10-06T10:00:00.000Z').getTime();
  it('hàng đợi duyệt lâu nhất trước, thời gian chờ, cờ ô lệch; quá 2 ngày → đỏ', () => {
    const items = approvalQueueItems(
      [
        {
          id: 'fur',
          supplierName: 'Furama',
          seasonName: 'Thu–Đông 2026',
          cellTotal: 16,
          submitterName: 'Phạm Ngọc Lan',
          submittedAt: '2026-10-06T08:00:00.000Z',
          conflictCount: 1,
          firstConflict: { label: 'Ocean Suite × Âu–Mỹ–Úc', text: '+24% so với Thu–Đông 2025' },
        },
        {
          id: 'las',
          supplierName: 'La Siesta',
          seasonName: 'Thu–Đông 2026',
          cellTotal: 12,
          submitterName: 'Phạm Ngọc Lan',
          submittedAt: '2026-10-02T08:30:00.000Z',
          conflictCount: 0,
        },
      ],
      DAY,
      now,
    );
    expect(items.map((i) => [i.id, i.urgency])).toEqual([
      ['appr-las', 'danger'],
      ['appr-fur', 'warning'],
    ]);
    expect(items[0].reason).toContain('chờ 4 ngày');
    expect(items[1]).toMatchObject({
      title: 'Furama — Thu–Đông 2026 · 16 ô',
      warning: '1 ô lệch +24% so với Thu–Đông 2025 (Ocean Suite × Âu–Mỹ–Úc)',
      reason: expect.stringContaining('chờ 2 giờ'),
      action: { to: '/approvals/fur' },
    });
  });

  it('HĐ sắp hết hạn gần nhất trước, mở tab Hợp đồng; đề xuất dùng chung chưa duyệt', () => {
    const rows = expiringContracts([
      {
        id: 'a',
        supplierId: 'sup-a',
        supplierName: 'A',
        code: 'A-1',
        status: 'expiring',
        validTo: '2026-10-31',
        daysLeft: 25,
      },
      {
        id: 'b',
        supplierId: 'sup-b',
        supplierName: 'B',
        code: 'B-1',
        status: 'expiring',
        validTo: '2026-10-28',
        daysLeft: 22,
      },
      {
        id: 'c',
        supplierId: 'sup-c',
        supplierName: 'C',
        code: 'C-1',
        status: 'active',
        validTo: '2027-10-28',
        daysLeft: 387,
      },
    ]);
    expect(rows.map((r) => [r.id, r.link])).toEqual([
      ['b', '/suppliers/sup-b?tab=contracts'],
      ['a', '/suppliers/sup-a?tab=contracts'],
    ]);
    const shared = sharedRuleRows([
      { id: 'p', name: 'Phụ thu Tết', status: 'pending', proposedAt: '2026-10-05T09:00:00.000Z' },
      { id: 'r', name: 'Giảm 3%', status: 'rejected', rejectReason: 'Sai sàn' },
      { id: 'ok', name: 'Sàn 12%', status: 'approved' },
    ]);
    expect(shared.map((s) => s.note)).toEqual([
      'Bạn đề xuất 05/10/2026 · đang chờ Tổng quản duyệt',
      'Bị từ chối: Sai sàn',
    ]);
    expect(shared[0].link).toBe('/rules/shared?rule=p');
  });

  it('cảnh báo markup khi thực tế dưới khoảng gợi ý của phân khúc', () => {
    const snap = (cost: number, revenue: number) => ({
      totalCostUsd: cost,
      totalRevenueUsd: revenue,
      grossMarginUsd: revenue - cost,
      marginPct: 0,
      pricePerPaxUsd: 0,
      singleSupplementPerPaxUsd: 0,
      capturedAt: '',
    });
    const alerts = markupAlerts(
      [
        {
          segmentId: 'ea',
          status: 'confirmed',
          confirmedAt: '2026-10-02T00:00:00Z',
          totalsSnapshot: snap(1000, 1110),
        },
        {
          segmentId: 'ea',
          status: 'confirmed',
          confirmedAt: '2026-08-02T00:00:00Z',
          totalsSnapshot: snap(1000, 2000),
        },
        {
          segmentId: 'eu',
          status: 'confirmed',
          confirmedAt: '2026-10-02T00:00:00Z',
          totalsSnapshot: snap(1000, 1200),
        },
      ],
      [
        { id: 'ea', name: 'Đông Á', markupMinPct: 12, markupMaxPct: 18, sortOrder: 1 },
        { id: 'eu', name: 'Âu–Mỹ–Úc', markupMinPct: 15, markupMaxPct: 25, sortOrder: 2 },
      ],
      { from: '2026-10-01', to: '2026-10-31' },
    );
    expect(alerts).toEqual([
      expect.objectContaining({ segmentName: 'Đông Á', actualPct: expect.closeTo(11, 5), quotesCount: 1 }),
    ]);
  });
});
