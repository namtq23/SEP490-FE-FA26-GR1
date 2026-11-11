import { describe, expect, it } from 'vitest';
import type { SupplierPrice } from '@/features/price-sheets/services/supplier-prices.api';
import { liveNetByItem, priceItemId } from './live-prices';

const price = (over: Partial<SupplierPrice> = {}): SupplierPrice => ({
  id: 1,
  serviceCategory: 'VISA',
  serviceName: 'Công văn + Fast Track',
  priceContractId: null,
  contractNumber: null,
  seasonId: null,
  seasonName: null,
  marketSegmentId: null,
  roomTypeId: null,
  vehicleRouteId: null,
  visaServiceId: 7,
  menuPackageId: null,
  ticketTypeId: null,
  unitPrice: 45,
  netPrice: 45,
  currencyCode: 'USD',
  pricingUnit: 'PERSON',
  validFrom: '2026-01-01',
  validTo: '2026-12-31',
  isActive: true,
  conditions: null,
  focPaidQuantity: null,
  focFreeQuantity: null,
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...over,
});

describe('live prices of a supplier', () => {
  it('lấy id mục dịch vụ theo loại NCC', () => {
    expect(priceItemId(price(), 'visa')).toBe('7');
    expect(priceItemId(price({ visaServiceId: null, roomTypeId: 3 }), 'hotel')).toBe('3');
    expect(priceItemId(price(), 'hotel')).toBeNull();
  });

  it('lấy giá NET thấp nhất đang hiệu lực của từng dịch vụ', () => {
    const prices = [
      price({ id: 1, netPrice: 50 }),
      price({ id: 2, netPrice: 40, pricingUnit: 'GROUP' }),
      price({ id: 3, visaServiceId: 8, netPrice: 12 }),
    ];
    expect(liveNetByItem(prices, 'visa', '2026-06-01')).toEqual({
      '7': { net: 40, currency: 'USD' },
      '8': { net: 12, currency: 'USD' },
    });
  });

  it('bỏ giá ngừng dùng, hết hạn, chưa áp dụng; rơi về unitPrice khi thiếu net', () => {
    const prices = [
      price({ id: 1, isActive: false, netPrice: 10 }),
      price({ id: 2, validTo: '2026-03-31', netPrice: 20 }),
      price({ id: 3, validFrom: '2027-01-01', validTo: '2027-12-31', netPrice: 30 }),
      price({ id: 4, visaServiceId: 9, netPrice: null, unitPrice: 55 }),
    ];
    expect(liveNetByItem(prices, 'visa', '2026-06-01')).toEqual({ '9': { net: 55, currency: 'USD' } });
    expect(liveNetByItem(undefined, 'visa')).toEqual({});
  });
});
