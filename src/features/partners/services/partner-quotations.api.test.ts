import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { partnerQuotations, type PartnerQuotationHeader } from './partner-quotations.api';

afterEach(() => vi.restoreAllMocks());
const row = (patch: Partial<PartnerQuotationHeader> = {}): PartnerQuotationHeader =>
  ({
    id: 1,
    quotationNumber: 'BG-001',
    versionNumber: 1,
    partnerAgentId: 10,
    createdBy: 2,
    status: 'CONFIRMED',
    createdAt: '2026-11-01T00:00:00Z',
    confirmedAt: '2026-11-02T00:00:00Z',
    deletedAt: null,
    archivedAt: null,
    ...patch,
  }) as PartnerQuotationHeader;
const page = (data: PartnerQuotationHeader[], totalPages = 1) => ({ data, meta: { totalPages } });

describe('all linked quotations in partner details', () => {
  it('requests the exact partner and current seller, excludes other sellers and partners', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValue(page([row(), row({ id: 2, createdBy: 3 }), row({ id: 3, partnerAgentId: 11 })]));
    const result = await partnerQuotations(10, '2');
    expect(get).toHaveBeenCalledWith('/quotations', {
      partnerAgentId: 10,
      createdBy: '2',
      page: 1,
      pageSize: 100,
    });
    expect(result.map((r) => r.quotation.id)).toEqual([1]);
  });
  it('groups confirmed versions across pages and opens the selected older approval', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValueOnce(page([row({ appliedVersionId: 1 })], 2))
      .mockResolvedValueOnce(page([row({ id: 3, versionNumber: 3, appliedVersionId: 1 })], 2));
    const result = await partnerQuotations(10, '2');
    expect(get).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject([{ quotation: { id: 1 }, isApplied: true }]);
    expect(result[0].versions.map((v) => v.id)).toEqual([3, 1]);
  });
  it('does not let a newer draft hide an older confirmed quotation', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(
      page([
        row({ appliedVersionId: 1 }),
        row({ id: 2, versionNumber: 2, status: 'DRAFT', appliedVersionId: 1 }),
      ]),
    );
    expect(await partnerQuotations(10, '2')).toMatchObject([
      {
        quotation: { id: 1 },
        versions: [
          { id: 2, status: 'DRAFT' },
          { id: 1, status: 'CONFIRMED' },
        ],
      },
    ]);
  });
  it('keeps cancelled and archived history, excludes deleted versions and does not infer an applied approval', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(
      page([
        row({ id: 1, appliedVersionId: 4 }),
        row({ id: 2, versionNumber: 2, appliedVersionId: 4 }),
        row({ id: 3, versionNumber: 3, status: 'CANCELLED' }),
        row({ id: 4, versionNumber: 4, status: 'ARCHIVED', archivedAt: '2026-11-03' }),
        row({ id: 5, versionNumber: 5, deletedAt: '2026-11-03' }),
      ]),
    );
    expect(await partnerQuotations(10, '2')).toMatchObject([
      { quotation: { id: 4 }, versions: [{ id: 4 }, { id: 3 }, { id: 2 }, { id: 1 }], isApplied: false },
    ]);
  });
  it('allows view-all callers to load approvals from multiple sellers', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(
      page([row(), row({ id: 2, quotationNumber: 'BG-002', createdBy: 3 })]),
    );
    expect(await partnerQuotations(10)).toHaveLength(2);
  });
  it('distinguishes empty results from failed or malformed requests', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue(page([], 0));
    expect(await partnerQuotations(10, '2')).toEqual([]);
    get.mockRejectedValueOnce(new Error('API unavailable'));
    await expect(partnerQuotations(10, '2')).rejects.toThrow('API unavailable');
    get.mockResolvedValueOnce({ data: [], meta: {} });
    await expect(partnerQuotations(10, '2')).rejects.toThrow('không đúng định dạng');
  });
});
