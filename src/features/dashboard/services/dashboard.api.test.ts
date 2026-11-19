import { afterEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/features/auth/services/auth.api';
import { httpClient } from '@/lib/http-client';
import * as listApi from '@/features/quotes/services/quotation-list.api';
import { dashboardApi } from './dashboard.api';
import type { AuthSession } from '@/features/auth/services/auth.service';

afterEach(() => vi.restoreAllMocks());

describe('seller dashboard real API', () => {
  it('derives empty work and zero KPIs from real quotations without requesting the missing endpoint', async () => {
    vi.spyOn(authApi, 'getSession').mockResolvedValue({ user: { id: '7', role: 'seller' } } as AuthSession);
    const list = vi.spyOn(listApi, 'listQuotationRows').mockResolvedValue([]);
    const get = vi.spyOn(httpClient, 'get');
    const work = await dashboardApi.myWork();
    expect(list).toHaveBeenCalledWith({ ownerId: '7' });
    expect(get).not.toHaveBeenCalled();
    expect(work).toMatchObject({
      role: 'seller',
      todo: [],
      departures: [],
      kpis: [
        { key: 'quotes', value: 0 },
        { key: 'confirmed', value: 0 },
        { key: 'close-rate', value: null },
        { key: 'margin', value: null },
      ],
    });
  });

  it('shows a load error when quotations fail instead of an all-clear dashboard', async () => {
    vi.spyOn(authApi, 'getSession').mockResolvedValue({ user: { id: '7', role: 'seller' } } as AuthSession);
    vi.spyOn(listApi, 'listQuotationRows').mockRejectedValue(new Error('API unavailable'));
    await expect(dashboardApi.myWork()).rejects.toThrow('API unavailable');
  });
});
