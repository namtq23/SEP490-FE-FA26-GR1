import { afterEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/features/auth/services/auth.api';
import { httpClient } from '@/lib/http-client';
import { dashboardApi } from './dashboard.api';
import type { AuthSession } from '@/features/auth/services/auth.service';

afterEach(() => vi.restoreAllMocks());

const meta = { page: 1, pageSize: 10, total: 0, totalPages: 0 };
const empty = {
  asOf: '2026-11-23',
  soonExpiringDays: 3,
  monthlyQuotationCount: 0,
  drafts: { data: [], meta },
  waiting: { data: [], meta },
  departures: [],
  pendingPrices: { data: [], meta },
  ruleAlerts: { data: [], meta },
  reminders: { expiredOffers: 0, expiringOffers: 0, overdueDrafts: 0, departingSoon: 0 },
  monthlyFinance: { from: '2026-11-01', to: '2026-11-30', confirmedCount: 0, currencies: [] },
};
const quote = {
  id: 7,
  quotationNumber: 'BG-7',
  versionNumber: 7,
  status: 'DRAFT',
  partnerName: 'Agent',
  tourName: 'Tour',
  startDate: '2026-12-10',
  payingGuestCount: 20,
  focGuestCount: 1,
  currencyCode: 'USD',
  pricePerPerson: 100,
  createdAt: '2026-11-01T10:00:00Z',
  sentAt: null,
  validUntil: '2026-11-30',
  appliedVersionId: 2,
  appliedVersionNumber: 2,
  daysToExpiry: 7,
  expiry: 'valid',
  waitingDays: null,
};
function setup(response: unknown = empty) {
  vi.spyOn(authApi, 'getSession').mockResolvedValue({ user: { id: '7', role: 'seller' } } as AuthSession);
  return vi.spyOn(httpClient, 'get').mockResolvedValue(response);
}

describe('seller dashboard real API', () => {
  it('requests consolidated work with separate pages and no client owner', async () => {
    const get = setup();
    const work = await dashboardApi.myWork('month', { draftPage: 2, waitingPage: 3 });
    expect(get).toHaveBeenCalledExactlyOnceWith('/me/work', {
      draftPage: 2,
      waitingPage: 3,
      pageSize: 10,
      pendingPage: 1,
      rulePage: 1,
    });
    expect(work).toMatchObject({
      role: 'seller',
      todo: [],
      departures: [],
      kpis: [{ key: 'quotes', value: 0 }],
    });
  });
  it('shows v7 draft despite applied v2, linked to its exact version', async () => {
    setup({ ...empty, drafts: { data: [quote], meta: { ...meta, total: 1, totalPages: 1 } } });
    expect(await dashboardApi.myWork()).toMatchObject({
      todo: [
        {
          code: 'BG-7 · v7',
          reason: expect.stringContaining('Đang áp dụng v2'),
          action: { to: '/quotes/7' },
        },
      ],
    });
  });
  it('does not describe long waiting time as expired while validity remains current', async () => {
    setup({
      ...empty,
      waiting: {
        data: [{ ...quote, status: 'SENT', sentAt: '2026-11-01T10:00:00Z', waitingDays: 22 }],
        meta,
      },
    });
    expect(await dashboardApi.myWork()).toMatchObject({
      todo: [
        { kind: 'quote_waiting', urgency: 'normal', reason: expect.stringContaining('Chờ phản hồi 22 ngày') },
      ],
    });
  });
  it('highlights expiry and uses full counts rather than the loaded page length', async () => {
    setup({
      ...empty,
      waiting: {
        data: [{ ...quote, status: 'SENT', expiry: 'expired', daysToExpiry: -1 }],
        meta: { ...meta, total: 25, totalPages: 3 },
      },
    });
    expect(await dashboardApi.myWork()).toMatchObject({
      subtitle: expect.stringContaining('25 việc cần xử lý'),
      todo: [{ urgency: 'danger', reason: expect.stringContaining('Đã hết hạn') }],
    });
  });
  it('surfaces endpoint/contract failures instead of showing an all-clear dashboard', async () => {
    const get = setup();
    get.mockRejectedValueOnce(new Error('API unavailable'));
    await expect(dashboardApi.myWork()).rejects.toThrow('API unavailable');
    get.mockResolvedValueOnce({});
    await expect(dashboardApi.myWork()).rejects.toThrow();
  });
});
