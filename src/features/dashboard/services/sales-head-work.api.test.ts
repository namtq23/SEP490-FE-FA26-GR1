import { describe, expect, it, vi } from 'vitest';

vi.mock('@/features/quotes/services/quotation-approval.api', () => ({
  listPendingApprovalQuotations: vi.fn(async () => [
    { id: 1, createdBy: 7 },
    { id: 2, createdBy: 8 },
    { id: 3, createdBy: 99 }, // do chính người duyệt tạo: không tính
  ]),
}));
vi.mock('@/features/partners/services/partners.api', () => ({
  partnersService: {
    ownerCandidates: vi.fn(async () => [
      { id: 7, employeeCode: 'SALE-01', fullName: 'Hà', partnerCount: 1 },
      { id: 8, employeeCode: 'SALE-02', fullName: 'Linh', partnerCount: 4 },
    ]),
    list: vi.fn(async () => ({ data: [], meta: { page: 1, pageSize: 1, total: 3, totalPages: 3 } })),
  },
}));

const { salesHeadWorkFromApi } = await import('./sales-head-work.api');
const { partnersService } = await import('@/features/partners/services/partners.api');

describe('salesHeadWorkFromApi', () => {
  it('counts approvals (not my own), unassigned and assigned partners, busiest sale first', async () => {
    const work = await salesHeadWorkFromApi('99');
    expect(partnersService.list).toHaveBeenCalledWith({ owner: 'unassigned', page: 1, pageSize: 1 });
    expect(work.role).toBe('sales_head');
    expect(work.unassignedCount).toBe(3);
    expect(work.sales.map((s) => s.id)).toEqual([8, 7]);
    expect(Object.fromEntries(work.kpis.map((k) => [k.key, k.value]))).toEqual({
      'to-approve': 2,
      unassigned: 3,
      assigned: 5,
      sales: 2,
    });
  });
});
