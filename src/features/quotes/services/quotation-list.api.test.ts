import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { listQuotationRows, toQuotationRow, type BackendQuotationHeader } from './quotation-list.api';

export const quotationHeader: BackendQuotationHeader = {
  id: 42,
  quotationNumber: 'BG-0042',
  versionNumber: 1,
  status: 'SENT',
  tourName: 'Hà Nội',
  partnerName: 'Đối tác A',
  marketSegmentId: 3,
  createdBy: 7,
  startDate: '2026-11-01',
  endDate: '2026-11-05',
  payingGuestCount: 20,
  focGuestCount: 1,
  currencyCode: 'USD',
  exchangeRateBaseCurrency: 'VND',
  exchangeRate: 26000,
  markupPercent: 25,
  isNoShopping: true,
  totalCostAmount: 1600,
  totalAmount: 2000,
  pricePerPerson: 100,
  singleRoomSupplement: 20,
  createdAt: '2026-10-20T00:00:00Z',
  sentAt: '2026-10-21T00:00:00Z',
  confirmedAt: null,
  cancelledAt: null,
  cancelReason: null,
};

afterEach(() => vi.restoreAllMocks());

describe('real quotation list contract', () => {
  it('uses approved status, totals and tab filters consistently when a later draft has different money', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: [
        {
          ...quotationHeader,
          status: 'CONFIRMED',
          appliedVersionId: 42,
          appliedVersionNumber: 1,
          totalAmount: 1000,
          pricePerPerson: 50,
        },
        {
          ...quotationHeader,
          id: 43,
          versionNumber: 2,
          status: 'DRAFT',
          appliedVersionId: 42,
          appliedVersionNumber: 1,
          totalAmount: 99999,
          pricePerPerson: 4999.95,
        },
      ],
      meta: { totalPages: 1 },
    });
    const rows = await listQuotationRows({ status: 'confirmed' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      quote: { id: '42', status: 'confirmed', totalsSnapshot: { totalRevenueUsd: 1000 } },
      pricePerPaxUsd: 50,
      versionInfo: { latestId: 43, latestStatus: 'DRAFT' },
    });
    expect(await listQuotationRows({ status: 'draft' })).toHaveLength(0);
  });
  it('does not use an archived version as active when a draft is the remaining work', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: [
        { ...quotationHeader, status: 'ARCHIVED' },
        { ...quotationHeader, id: 43, versionNumber: 2, status: 'DRAFT', appliedVersionId: 42 },
      ],
      meta: { totalPages: 1 },
    });
    const rows = await listQuotationRows();
    expect(rows[0].quote).toMatchObject({ id: '43', status: 'draft' });
    expect(rows[0].versionInfo?.appliedId).toBeUndefined();
  });
  it('uses the saved applied selection even when a newer version is also confirmed', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: [
        {
          ...quotationHeader,
          id: 43,
          versionNumber: 2,
          status: 'CONFIRMED',
          confirmedAt: '2026-11-18',
          appliedVersionId: 43,
          appliedVersionNumber: 2,
        },
        {
          ...quotationHeader,
          id: 45,
          versionNumber: 5,
          status: 'CONFIRMED',
          confirmedAt: '2026-11-19',
          appliedVersionId: 43,
          appliedVersionNumber: 2,
        },
      ],
      meta: { page: 1, totalPages: 1 },
    });
    expect((await listQuotationRows())[0]).toMatchObject({
      quote: { id: '43', status: 'confirmed' },
      versionInfo: { appliedId: 43, appliedNumber: 2 },
    });
  });
  it('does not infer an applied version from confirmation dates when no selection is active', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: [
        {
          ...quotationHeader,
          status: 'CONFIRMED',
          confirmedAt: '2026-11-18',
          appliedVersionId: null,
          appliedVersionNumber: null,
        },
      ],
      meta: { page: 1, totalPages: 1 },
    });
    expect((await listQuotationRows())[0].versionInfo?.appliedId).toBeUndefined();
  });
  it('represents the family with its applied approval and keeps the newer draft accessible', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: [
        { ...quotationHeader, status: 'CONFIRMED', confirmedAt: '2026-11-18T00:00:00Z' },
        {
          ...quotationHeader,
          id: 43,
          versionNumber: 2,
          status: 'DRAFT',
          appliedVersionId: 42,
          appliedVersionNumber: 1,
        },
      ],
      meta: { page: 1, totalPages: 1 },
    });
    const rows = await listQuotationRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      quote: { id: '42', status: 'confirmed' },
      versionInfo: {
        count: 2,
        appliedId: 42,
        appliedNumber: 1,
        latestId: 43,
        latestNumber: 2,
        latestStatus: 'DRAFT',
      },
    });
  });
  it('maps numeric ids, statuses, dates and database totals into list rows', () => {
    expect(toQuotationRow(quotationHeader)).toMatchObject({
      quote: {
        id: '42',
        code: 'BG-0042',
        revision: 0,
        status: 'sent',
        ownerId: '7',
        segmentId: '3',
        departureDate: '2026-11-01',
        days: 5,
        nights: 4,
        pax: 20,
        groupFoc: 1,
        totalsSnapshot: { totalCostUsd: 1600, totalRevenueUsd: 2000 },
      },
      pricePerPaxUsd: 100,
      marginPct: 20,
    });
    expect(toQuotationRow({ ...quotationHeader, status: 'READY' }).quote.status).toBe('draft');
  });

  it('fetches every page with the backend owner filter and keeps the latest version', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValueOnce({ data: [quotationHeader], meta: { page: 1, totalPages: 2 } })
      .mockResolvedValueOnce({
        data: [{ ...quotationHeader, id: 43, versionNumber: 2 }],
        meta: { page: 2, totalPages: 2 },
      });
    const rows = await listQuotationRows({ ownerId: '7' });
    expect(get).toHaveBeenNthCalledWith(1, '/quotations', { page: 1, pageSize: 100, createdBy: '7' });
    expect(get).toHaveBeenNthCalledWith(2, '/quotations', { page: 2, pageSize: 100, createdBy: '7' });
    expect(rows).toHaveLength(1);
    expect(rows[0].quote).toMatchObject({ id: '43', revision: 1 });
  });

  it('mine: hỏi BE báo giá tôi tạo hoặc được chia sẻ, giữ cả báo giá của người khác trả về', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({
      data: [{ ...quotationHeader, createdBy: 99 }],
      meta: { page: 1, totalPages: 1 },
    });
    const rows = await listQuotationRows({ mine: true });
    expect(get).toHaveBeenCalledWith('/quotations', expect.objectContaining({ access: 'mine' }));
    expect(rows.map((r) => r.quote.ownerId)).toEqual(['99']);
  });

  it('handles the empty paginated response without crashing', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [], meta: { page: 1, totalPages: 0 } });
    await expect(listQuotationRows()).resolves.toEqual([]);
  });

  it('preserves errors and rejects malformed responses instead of pretending the list is empty', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: {} });
    await expect(listQuotationRows()).rejects.toThrow('không đúng định dạng');
    get.mockRejectedValue(new Error('API unavailable'));
    await expect(listQuotationRows()).rejects.toThrow('API unavailable');
  });

  it('filters mapped statuses, segment and partner search; omits archived records', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: [quotationHeader, { ...quotationHeader, id: 50, quotationNumber: 'OLD', status: 'ARCHIVED' }],
      meta: { page: 1, totalPages: 1 },
    });
    expect(await listQuotationRows({ status: 'sent', segmentId: '3', search: 'Đối tác A' })).toHaveLength(1);
    expect(await listQuotationRows({ status: 'draft' })).toEqual([]);
  });

  it('never labels a non-USD amount as USD without a conversion rate', () => {
    expect(() => toQuotationRow({ ...quotationHeader, currencyCode: 'VND' })).toThrow('Chưa có tỷ giá USD');
    expect(
      toQuotationRow({
        ...quotationHeader,
        currencyCode: 'VND',
        exchangeRateBaseCurrency: 'USD',
        exchangeRate: 1 / 25000,
        pricePerPerson: 2500000,
      }).pricePerPaxUsd,
    ).toBeCloseTo(100);
  });
});
