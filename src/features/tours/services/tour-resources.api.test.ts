import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('@/lib/http-client', () => ({
  httpClient: { get: vi.fn() },
}));

import { httpClient } from '@/lib/http-client';
import { tourResourcesService, type SupplierChoice } from './tour-resources.api';

function supplier(id: number, serviceCategory: SupplierChoice['serviceCategory']): SupplierChoice {
  return {
    id,
    code: `S${id}`,
    name: `Supplier ${id}`,
    serviceCategory,
    address: null,
    countryCode: null,
    chineseName: null,
    administrativeAreaId: null,
    administrativeAreaName: null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('tourResourcesService.suppliers', () => {
  it('returns the single page of results, dropping VISA suppliers', async () => {
    vi.mocked(httpClient.get).mockResolvedValue({
      data: [supplier(1, 'ACCOMMODATION'), supplier(2, 'VISA')],
      meta: { totalPages: 1 },
    });
    const result = await tourResourcesService.suppliers('ACCOMMODATION');
    expect(result.map((s) => s.id)).toEqual([1]);
    expect(httpClient.get).toHaveBeenCalledTimes(1);
    expect(httpClient.get).toHaveBeenCalledWith('/suppliers', {
      serviceCategory: 'ACCOMMODATION',
      page: 1,
      pageSize: 100,
    });
  });

  it('fetches and merges every remaining page when totalPages > 1', async () => {
    vi.mocked(httpClient.get).mockImplementation((_path, query) => {
      const page = (query as { page: number }).page;
      if (page === 1) return Promise.resolve({ data: [supplier(1, 'TRANSPORT')], meta: { totalPages: 3 } });
      if (page === 2) return Promise.resolve({ data: [supplier(2, 'TRANSPORT')], meta: { totalPages: 3 } });
      return Promise.resolve({ data: [supplier(3, 'TRANSPORT')], meta: { totalPages: 3 } });
    });
    const result = await tourResourcesService.suppliers('TRANSPORT');
    expect(result.map((s) => s.id).sort()).toEqual([1, 2, 3]);
    expect(httpClient.get).toHaveBeenCalledTimes(3);
  });

  it('treats an empty category as "no filter" (omits serviceCategory from the query)', async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: [], meta: { totalPages: 1 } });
    await tourResourcesService.suppliers('');
    expect(httpClient.get).toHaveBeenCalledWith('/suppliers', {
      serviceCategory: undefined,
      page: 1,
      pageSize: 100,
    });
  });
});

describe('tourResourcesService.resources', () => {
  it('requests resources for the given supplier id', async () => {
    const payload = { supplier: { id: 5, name: 'X', serviceCategory: 'TRANSPORT' }, resources: [], vehicleTypes: [] };
    vi.mocked(httpClient.get).mockResolvedValue(payload);
    const result = await tourResourcesService.resources(5);
    expect(httpClient.get).toHaveBeenCalledWith('/tours/resources', { supplierId: 5 });
    expect(result).toEqual(payload);
  });
});
