import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { rateApi } from './rate.api';
import type { ApiPriceSheetVersion } from './rate-versions.api';

const row: ApiPriceSheetVersion = {
  sheetId: 7,
  seasonId: 2,
  seasonName: 'Cao điểm 2027',
  version: 3,
  status: 'EXPIRED',
  effectiveFrom: '2027-01-01',
  effectiveTo: '2027-03-31',
  contractCode: 'HD-01',
  addendumLabel: 'PL-02 · v3',
  approvedBy: 5,
  approvedByName: 'Nguyễn An',
  approvedAt: '2026-11-20T03:04:05.000Z',
  superseded: true,
};

afterEach(() => vi.restoreAllMocks());

describe('rateApi.versions (UC-K03)', () => {
  it('reads the supplier history and maps it to the version sheet shape', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([row]);
    await expect(rateApi.versions('12')).resolves.toEqual([
      {
        sheetId: '7',
        seasonId: '2',
        version: 3,
        status: 'expired',
        effectiveFrom: '2027-01-01',
        effectiveTo: '2027-03-31',
        approvedBy: '5',
        approvedAt: '2026-11-20T03:04:05.000Z',
        seasonName: 'Cao điểm 2027',
        contractCode: 'HD-01',
        addendumLabel: 'PL-02 · v3',
        approvedByName: 'Nguyễn An',
        superseded: true,
      },
    ]);
    expect(get).toHaveBeenCalledWith('/price-sheets/suppliers/12/versions');
  });

  it('leaves unapproved drafts without approver and rejects malformed responses', async () => {
    const draft = {
      ...row,
      status: 'DRAFT' as const,
      approvedBy: null,
      approvedByName: null,
      approvedAt: null,
      addendumLabel: null,
      effectiveFrom: null,
      effectiveTo: null,
      superseded: false,
    };
    vi.spyOn(httpClient, 'get').mockResolvedValueOnce([draft]).mockResolvedValueOnce({});
    const [v] = await rateApi.versions('12');
    expect(v).toMatchObject({ status: 'draft', approvedBy: undefined, addendumLabel: undefined });
    await expect(rateApi.versions('12')).rejects.toThrow('không đúng định dạng');
  });
});
