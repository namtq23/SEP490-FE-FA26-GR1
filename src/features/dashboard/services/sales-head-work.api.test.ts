import { describe, expect, it, vi } from 'vitest';

vi.mock('@/features/quotes/services/quotation-approval.api', () => ({
  listPendingApprovalQuotations: vi.fn(async () => [
    { id: 1, createdBy: 7 },
    { id: 2, createdBy: 8 },
    { id: 3, createdBy: 99 }, // do chính người duyệt tạo: không tính
  ]),
}));

const { salesHeadWorkFromApi } = await import('./sales-head-work.api');

describe('salesHeadWorkFromApi', () => {
  it('counts quotations waiting for approval, not my own', async () => {
    const work = await salesHeadWorkFromApi('99');
    expect(work.role).toBe('sales_head');
    expect(Object.fromEntries(work.kpis.map((k) => [k.key, k.value]))).toEqual({ 'to-approve': 2 });
  });
});
