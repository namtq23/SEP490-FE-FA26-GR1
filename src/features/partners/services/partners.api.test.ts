import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { partnersService } from './partners.api';

afterEach(() => vi.restoreAllMocks());
describe('partner directory API contract', () => {
  it('uses the paginated directory endpoint with the supplied filters', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [], meta: { total: 0 } });
    await partnersService.list({ search: 'Agent', country: 'TW', page: 2 });
    expect(get).toHaveBeenCalledWith('/partners', { search: 'Agent', country: 'TW', page: 2 });
  });
  it('keeps numeric identities when loading and updating duplicate names', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ id: 42, name: 'Same name' });
    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValue({ id: 42 });
    const input = {
      code: 'TW-42',
      name: 'Same name',
      country: 'TW',
      contactName: null,
      phone: null,
      email: null,
    };
    await partnersService.get(42);
    await partnersService.update(42, input);
    expect(get).toHaveBeenCalledWith('/partners/42');
    expect(patch).toHaveBeenCalledWith('/partners/42', input);
  });
  it('propagates a rejected delete instead of pretending it succeeded', async () => {
    vi.spyOn(httpClient, 'delete').mockRejectedValue(new Error('Partner is in use'));
    await expect(partnersService.remove(42)).rejects.toThrow('Partner is in use');
  });
  it('calls the owner endpoints of the sales head (specs/truong-bp-sale §8)', async () => {
    const put = vi.spyOn(httpClient, 'put').mockResolvedValue({ id: 42 });
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([]);
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ transferredCount: 2 });
    await partnersService.assignOwner(42, { userId: 7, reason: 'Sale nghỉ việc' });
    await partnersService.ownerHistory(42);
    await partnersService.ownerCandidates();
    await partnersService.bulkTransfer({ fromUserId: 7, toUserId: 8, reason: 'Nghỉ việc' });
    expect(put).toHaveBeenCalledWith('/partners/42/owner', { userId: 7, reason: 'Sale nghỉ việc' });
    expect(get).toHaveBeenCalledWith('/partners/42/owner-history');
    expect(get).toHaveBeenCalledWith('/partners/owner/candidates');
    expect(post).toHaveBeenCalledWith('/partners/owner/bulk-transfer', {
      fromUserId: 7,
      toUserId: 8,
      reason: 'Nghỉ việc',
    });
  });
});
