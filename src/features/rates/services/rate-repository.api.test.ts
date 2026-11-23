import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { searchRepository, toRateEntry, type RepositoryPrice } from './rate-repository.api';
import { rateApi } from './rate.api';
const price: RepositoryPrice = {
  id: 10,
  supplierId: 2,
  supplierName: 'Hotel',
  serviceCategory: 'ACCOMMODATION',
  serviceName: 'Deluxe',
  roomTypeId: 1,
  vehicleRouteId: null,
  visaServiceId: null,
  menuPackageId: null,
  ticketTypeId: null,
  priceContractId: 5,
  seasonId: null,
  marketSegmentId: null,
  countryId: 1,
  vehicleRegionId: null,
  contractNumber: 'HD5',
  contractValidTo: '2026-12-31',
  currencyCode: 'USD',
  unitPrice: 100,
  offerPrice: 0,
  netPrice: 0,
  singleSupplement: 20,
  focPaidQuantity: 15,
  focFreeQuantity: 1,
  extraKmPrice: null,
  validFrom: '2026-11-01',
  validTo: '2026-12-31',
  starTierId: 3,
};
afterEach(() => vi.restoreAllMocks());
describe('real price repository adapter', () => {
  it('maps NET including zero, FOC, dates and general-segment prices without fabricating a sheet version', () => {
    expect(toRateEntry(price, '2026-12-01')).toMatchObject({
      cellId: '10',
      serviceItemId: 'hotel:1',
      net: 0,
      segmentId: 'all',
      validity: 'valid',
      focPolicy: { paid: 15, free: 1 },
      sheetId: '',
      sheetVersion: 0,
      starTierId: '3',
    });
    expect(toRateEntry(price, '2026-10-27', '3')).toMatchObject({ segmentId: '3', validity: 'upcoming' });
    expect(toRateEntry(price, '2027-01-01').validity).toBe('expired');
    expect(toRateEntry({ ...price, starTierId: null }, '2026-12-01').starTierId).toBeUndefined();
  });
  it('links a price to the approved sheet that produced it (UC-K03)', () => {
    expect(toRateEntry({ ...price, priceSheetId: 42, sheetVersion: 3 }, '2026-12-01')).toMatchObject({
      sheetId: '42',
      sheetVersion: 3,
    });
    expect(toRateEntry({ ...price, priceSheetId: null, sheetVersion: null }, '2026-12-01')).toMatchObject({
      sheetId: '',
      sheetVersion: 0,
    });
  });
  it('fetches all pages and translates filters to the existing API', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValueOnce({ data: [price], meta: { totalPages: 2 } })
      .mockResolvedValueOnce({ data: [{ ...price, id: 11 }], meta: { totalPages: 2 } });
    const rows = await searchRepository({
      serviceType: 'hotel',
      useDate: '2026-12-01',
      segmentId: '3',
      regionId: '1',
      search: 'Deluxe',
    });
    expect(rows).toHaveLength(2);
    expect(get).toHaveBeenNthCalledWith(
      1,
      '/prices/repository',
      expect.objectContaining({
        page: 1,
        serviceCategory: 'ACCOMMODATION',
        date: '2026-12-01',
        marketSegmentId: '3',
        countryId: '1',
        search: 'Deluxe',
      }),
    );
    expect(get).toHaveBeenNthCalledWith(2, '/prices/repository', expect.objectContaining({ page: 2 }));
  });
  it('sends starTierIds as CSV instead of throwing', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [price], meta: { totalPages: 1 } });
    await searchRepository({ starTierIds: ['1', '2'] });
    expect(get).toHaveBeenCalledWith('/prices/repository', expect.objectContaining({ starTierIds: '1,2' }));
  });
  it('omits date filtering when showing expired/upcoming prices', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [], meta: { totalPages: 0 } });
    await expect(searchRepository({ onlyValid: false })).resolves.toEqual([]);
    expect(get).toHaveBeenCalledWith('/prices/repository', expect.objectContaining({ date: undefined }));
  });
  it('keeps API failures visible and rejects malformed responses', async () => {
    const get = vi.spyOn(httpClient, 'get').mockRejectedValue(new Error('403'));
    await expect(searchRepository()).rejects.toThrow('403');
    get.mockResolvedValue({ data: {}, meta: { totalPages: 0 } });
    await expect(searchRepository()).rejects.toThrow('không đúng định dạng');
  });
  it('uses the same scoped API for comparison entries and differentiates overlapping native service ids', async () => {
    const visa = { ...price, id: 11, serviceCategory: 'VISA' as const, roomTypeId: null, visaServiceId: 1 };
    vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [price, visa], meta: { totalPages: 1 } });
    expect((await rateApi.itemRates(['visa:1'], '2026-12-01')).map((row) => row.cellId)).toEqual(['11']);
    expect((await rateApi.getEntries(['10'], '2026-12-01')).map((row) => row.cellId)).toEqual(['10']);
  });
  describe('UC-K04: tra theo id, không tải cả Kho giá', () => {
    it('getEntries chỉ hỏi đúng các ô cần, bỏ trùng và id sai dạng, không lọc ngày', async () => {
      const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [price], meta: { totalPages: 1 } });
      const rows = await rateApi.getEntries(['10', '10', 'abc', '0', ''], '2026-12-01');
      expect(rows.map((row) => row.cellId)).toEqual(['10']);
      expect(get).toHaveBeenCalledTimes(1);
      const params = get.mock.calls[0]![1] as Record<string, unknown>;
      expect(params).toMatchObject({ ids: '10', page: 1 });
      expect(params).not.toHaveProperty('date');
      expect(params).not.toHaveProperty('serviceCategory');
    });

    it('itemRates đổi serviceItemId sang định dạng LOẠI:id của API', async () => {
      const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [price], meta: { totalPages: 1 } });
      const rows = await rateApi.itemRates(['hotel:1', 'vehicle:3', 'bad', 'hotel:x'], '2026-12-01');
      expect(rows.map((row) => row.cellId)).toEqual(['10']);
      expect(get.mock.calls[0]![1]).toMatchObject({ serviceItemIds: 'ACCOMMODATION:1,TRANSPORT:3' });
    });

    it('không gọi API khi không có id hợp lệ', async () => {
      const get = vi.spyOn(httpClient, 'get');
      expect(await rateApi.getEntries([], '2026-12-01')).toEqual([]);
      expect(await rateApi.getEntries(['x'], '2026-12-01')).toEqual([]);
      expect(await rateApi.itemRates(['nope'], '2026-12-01')).toEqual([]);
      expect(get).not.toHaveBeenCalled();
    });

    it('chia lô 100 id mỗi lần gọi và đọc đủ mọi trang', async () => {
      const ids = Array.from({ length: 230 }, (_, i) => String(i + 1));
      const get = vi.spyOn(httpClient, 'get').mockImplementation(async (_url, params) => {
        const asked = String((params as { ids: string }).ids).split(',');
        const page = (params as { page: number }).page;
        return {
          data: page === 1 ? asked.map((id) => ({ ...price, id: Number(id) })) : [],
          meta: { totalPages: 2 },
        };
      });
      const rows = await rateApi.getEntries(ids, '2026-12-01');
      expect(rows).toHaveLength(230);
      const sizes = get.mock.calls
        .filter(([, p]) => (p as { page: number }).page === 1)
        .map(([, p]) => String((p as { ids: string }).ids).split(',').length);
      expect(sizes.sort((a, b) => a - b)).toEqual([30, 100, 100]);
      expect(get).toHaveBeenCalledTimes(6);
    });

    it('vẫn đúng khi BE cũ bỏ qua tham số và trả cả Kho giá (lọc lại ở client)', async () => {
      vi.spyOn(httpClient, 'get').mockResolvedValue({
        data: [price, { ...price, id: 99 }],
        meta: { totalPages: 1 },
      });
      expect((await rateApi.getEntries(['99'])).map((row) => row.cellId)).toEqual(['99']);
    });

    it('lỗi API vẫn hiện ra, không nuốt', async () => {
      vi.spyOn(httpClient, 'get').mockRejectedValue(new Error('403'));
      await expect(rateApi.getEntries(['10'])).rejects.toThrow('403');
    });
  });
});
