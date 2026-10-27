import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient, HttpError } from '@/lib/http-client';
import { getQuotationDetail, toQuotationDetail, type BackendQuotationDetail } from './quotation-detail.api';

const detail: BackendQuotationDetail = {
  id: 1,
  quotationNumber: 'SAMPLE-001',
  versionNumber: 1,
  status: 'DRAFT',
  validUntil: '2026-11-30',
  tourName: 'Tour mẫu',
  partnerName: 'Đối tác mẫu',
  marketSegmentId: 1,
  createdBy: 2,
  startDate: '2026-12-10',
  endDate: '2026-12-12',
  payingGuestCount: 20,
  focGuestCount: 1,
  currencyCode: 'USD',
  exchangeRateBaseCurrency: 'VND',
  exchangeRate: 26000,
  markupPercent: 15,
  isNoShopping: true,
  totalCostAmount: 3115,
  totalAmount: 3582.25,
  pricePerPerson: 179.11,
  singleRoomSupplement: 90,
  createdAt: '2026-10-27T00:00:00Z',
  sentAt: null,
  confirmedAt: null,
  cancelledAt: null,
  cancelReason: null,
  items: [
    {
      id: 3,
      itemOrder: 1,
      name: 'Dịch vụ',
      description: null,
      quantity: 21,
      unit: 'MEAL',
      occurrenceCount: 2,
      supplierFocQuantity: 1,
      costQuantity: 20,
      saleQuantity: 21,
      costUnitPrice: 12,
      unitPrice: 13.8,
      costTotalAmount: 480,
      totalAmount: 579.6,
      priceSource: 'ESTIMATE',
      isApplied: true,
      optionIds: [10, 11],
    },
  ],
  options: [
    {
      id: 10,
      code: 'A',
      name: 'Tiêu chuẩn',
      isSelected: true,
      itemIds: [3],
      totalCostAmount: 3115,
      totalAmount: 3582.25,
      pricePerPerson: 179.11,
    },
    {
      id: 11,
      code: 'B',
      name: 'Nâng hạng',
      isSelected: false,
      itemIds: [3],
      totalCostAmount: 3775,
      totalAmount: 4341.25,
      pricePerPerson: 217.06,
    },
  ],
  dailyTotals: [],
  paxTiers: [{ minPayingGuests: 10, maxPayingGuests: 14 }],
  terms: [],
};

afterEach(() => vi.restoreAllMocks());

describe('quotation detail API boundary', () => {
  it('maps createdBy to string ownerId before the ownership guard runs', () => {
    const q = toQuotationDetail(detail);
    expect(q).toMatchObject({
      id: '1',
      code: 'SAMPLE-001',
      revision: 0,
      ownerId: '2',
      status: 'draft',
      pax: 20,
      groupFoc: 1,
    });
    expect(q.ownerId).toBe(String(detail.createdBy));
    expect(toQuotationDetail({ ...detail, createdBy: 999 }).ownerId).toBe('999');
  });

  it('preserves stored totals and independent sale/cost quantities for the read view', () => {
    const q = toQuotationDetail(detail);
    expect(q.apiDetail).toEqual(detail);
    expect(q.apiDetail?.items[0]).toMatchObject({ occurrenceCount: 2, costQuantity: 20, saleQuantity: 21 });
    expect(q.totalsSnapshot).toMatchObject({
      totalCostUsd: 3115,
      totalRevenueUsd: 3582.25,
      pricePerPaxUsd: 179.11,
    });
    expect(q.paxTiers).toEqual([{ min: 10, max: 14 }]);
  });

  it('does not invent ownership when the backend contract is malformed', () => {
    expect(() =>
      toQuotationDetail({ ...detail, createdBy: undefined } as unknown as BackendQuotationDetail),
    ).toThrow('không đúng định dạng');
    expect(() => toQuotationDetail({ ...detail, items: null } as unknown as BackendQuotationDetail)).toThrow(
      'không đúng định dạng',
    );
  });

  it('reads and normalizes the actual detail endpoint; preserves HTTP permission errors', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue(detail);
    await expect(getQuotationDetail('1')).resolves.toMatchObject({ ownerId: '2', apiDetail: detail });
    expect(get).toHaveBeenCalledWith('/quotations/1');
    get.mockRejectedValue(new HttpError(403, 'Forbidden'));
    await expect(getQuotationDetail('1')).rejects.toMatchObject({ status: 403 });
  });
});
