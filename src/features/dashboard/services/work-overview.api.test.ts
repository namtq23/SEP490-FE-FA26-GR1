import { describe, expect, it } from 'vitest';
import { overviewToWork, type WorkOverviewResponse } from './work-overview.api';
const meta = { page: 1, pageSize: 10, total: 1, totalPages: 1 };
const quotation = {
  id: 193,
  versionNumber: 7,
  quotationNumber: 'BG',
  partnerName: 'Agent',
  tourName: 'Tour',
  startDate: '2026-12-10',
};
const data: WorkOverviewResponse = {
  pendingPrices: {
    data: [
      { quotation, itemId: 88, itemName: 'Deluxe', dayNumber: 2, supplierName: 'Hotel', reason: 'Chờ giá' },
    ],
    meta,
  },
  ruleAlerts: {
    data: [
      {
        quotation,
        issues: [
          {
            code: 'INVALID_PRICE',
            message: 'Giá hết hiệu lực',
            itemId: 88,
            itemName: 'Deluxe',
            dayNumber: 2,
          },
        ],
      },
    ],
    meta,
  },
  monthlyFinance: { from: '2026-11-01', to: '2026-11-30', confirmedCount: 0, currencies: [] },
  reminders: { expiredOffers: 1, expiringOffers: 2, overdueDrafts: 0, departingSoon: 1 },
};
describe('seller overview adapter', () => {
  it('links pending prices and rules to the exact version/item', () => {
    const result = overviewToWork(data);
    expect(result.pendingPrices.tasks[0]).toMatchObject({
      title: 'Ngày 2 · Deluxe',
      action: { to: '/quotes/193?item=88' },
    });
    expect(result.ruleAlerts.tasks[0]).toMatchObject({
      reason: 'Deluxe: Giá hết hiệu lực',
      action: { to: '/quotes/193?item=88' },
    });
    expect(result.reminders.expiringOffers).toBe(2);
  });
  it('does not invent a currency or total for an empty month', () => {
    expect(overviewToWork(data).monthlyFinance.currencies).toEqual([]);
  });
});
