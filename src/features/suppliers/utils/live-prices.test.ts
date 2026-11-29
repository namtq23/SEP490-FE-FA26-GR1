import { describe, expect, it } from 'vitest';
import type { SupplierPrice } from '@/features/price-sheets/services/supplier-prices.api';
import { liveNetByItem, priceItemId, splitServiceName } from './live-prices';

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

  it('bỏ giá ngừng dùng, hết hạn; rơi về unitPrice khi thiếu net', () => {
    const prices = [
      price({ id: 1, isActive: false, netPrice: 10 }),
      price({ id: 2, validTo: '2026-03-31', netPrice: 20 }),
      price({ id: 4, visaServiceId: 9, netPrice: null, unitPrice: 55 }),
    ];
    expect(liveNetByItem(prices, 'visa', '2026-06-01')).toEqual({ '9': { net: 55, currency: 'USD' } });
    expect(liveNetByItem(undefined, 'visa')).toEqual({});
  });
});
describe('splitServiceName', () => {
  it('tách tên nhà hàng khỏi tên suất ăn', () => {
    expect(splitServiceName('Nhà hàng Hoa Sen — Chi nhánh Mỹ Khê – Set 10 USD')).toEqual({
      name: 'Set 10 USD',
      sub: 'Nhà hàng Hoa Sen — Chi nhánh Mỹ Khê',
    });
  });

  it('tách tên khách sạn khỏi hạng phòng', () => {
    expect(splitServiceName('Biển Xanh Resort – Deluxe Twin')).toEqual({
      name: 'Deluxe Twin',
      sub: 'Biển Xanh Resort',
    });
  });

  it('giữ nguyên tên không có dấu phân cách (tuyến xe, dịch vụ visa)', () => {
    expect(splitServiceName('Công văn + Fast Track')).toEqual({
      name: 'Công văn + Fast Track',
      sub: null,
    });
  });

  it('ghép lại phần đuôi khi tên mục dịch vụ cũng chứa dấu phân cách', () => {
    expect(splitServiceName('NCC – Set A – Bữa trưa')).toEqual({
      name: 'Set A – Bữa trưa',
      sub: 'NCC',
    });
  });

  it('thiếu tên thì có nhãn thay thế, không để ô trống', () => {
    expect(splitServiceName(null)).toEqual({ name: 'Dịch vụ', sub: null });
    expect(splitServiceName('')).toEqual({ name: 'Dịch vụ', sub: null });
  });

  it('chưa có giá hiệu lực → giá thấp nhất của đợt sắp áp dụng sớm nhất, kèm ngày bắt đầu', () => {
    const prices = [
      price({ id: 1, validFrom: '2027-05-01', validTo: '2027-12-31', netPrice: 20 }),
      price({ id: 2, validFrom: '2027-01-01', validTo: '2027-04-30', netPrice: 35 }),
      price({ id: 3, validFrom: '2027-01-01', validTo: '2027-04-30', netPrice: 30 }),
      // Mục 8 có giá đang hiệu lực → giá hiệu lực thắng giá sắp áp dụng.
      price({ id: 4, visaServiceId: 8, netPrice: 12 }),
      price({ id: 5, visaServiceId: 8, validFrom: '2027-01-01', validTo: '2027-12-31', netPrice: 5 }),
    ];
    expect(liveNetByItem(prices, 'visa', '2026-06-01')).toEqual({
      '7': { net: 30, currency: 'USD', from: '2027-01-01' },
      '8': { net: 12, currency: 'USD' },
    });
  });
});
