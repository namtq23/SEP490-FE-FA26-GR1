import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { tourRequestsService } from './tour-requests.api';
import type { TourRequestInput } from './tour-requests.types';

afterEach(() => vi.restoreAllMocks());
const input: TourRequestInput = {
  partnerAgentId: 7,
  startDate: '2027-03-01',
  adultCount: 20,
  childCount: 5,
  requirements: null,
};

describe('partner tour request API contract', () => {
  it('lists with the supplied filters on the paginated endpoint', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [], meta: { total: 0 } });
    await tourRequestsService.list({
      search: 'YC',
      partnerAgentId: 7,
      marketSegmentId: 3,
      sort: 'departure_asc',
      page: 2,
    });
    expect(get).toHaveBeenCalledWith('/tour-requests', {
      search: 'YC',
      partnerAgentId: 7,
      marketSegmentId: 3,
      sort: 'departure_asc',
      page: 2,
    });
  });
  it('creates and patches by numeric id so duplicate codes stay distinct', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ id: 42 });
    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValue({ id: 42 });
    await tourRequestsService.create(input);
    await tourRequestsService.update(42, { childCount: 8 });
    expect(post).toHaveBeenCalledWith('/tour-requests', input);
    expect(patch).toHaveBeenCalledWith('/tour-requests/42', { childCount: 8 });
  });
  it('propagates a rejected delete instead of pretending it succeeded', async () => {
    vi.spyOn(httpClient, 'delete').mockRejectedValue(new Error('Request already used by a tour'));
    await expect(tourRequestsService.remove(42)).rejects.toThrow('Request already used by a tour');
  });
});
