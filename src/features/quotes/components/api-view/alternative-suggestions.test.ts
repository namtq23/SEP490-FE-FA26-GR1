import { describe, expect, it } from 'vitest';
import type { RateEntry } from '@/features/rates/services/rate.types';
import { rateName, suggestAlternatives } from './alternative-suggestions';

const usd = { currencyCode: 'USD', exchangeRateBaseCurrency: 'VND', exchangeRate: 26000 };
const rate = (supplierId: string, serviceName: string, net: number, starTierId?: string, currency = 'USD') =>
  ({
    supplierId,
    supplierName: `NCC ${supplierId}`,
    serviceName,
    serviceType: 'hotel',
    net,
    currency,
    starTierId,
  }) as RateEntry;

const rates = [
  rate('main', 'Mường Thanh Grand – Deluxe', 100, 't4'),
  rate('nov', 'Novotel Hà Nội – Superior', 104, 't4'),
  rate('nov', 'Novotel Hà Nội – Deluxe', 130, 't4'),
  rate('she', 'Sheraton West – Deluxe', 3_380_000, 't4', 'VND'),
  rate('lux', 'Lotte – Deluxe', 180, 't5'),
  rate('cheap', 'Hanoi Pearl – Standard', 70, 't4'),
];

describe('suggestAlternatives', () => {
  it('cùng hạng sao, bỏ NCC chính, lấy giá thấp nhất mỗi NCC, quy đổi tiền, sắp theo độ chênh', () => {
    const out = suggestAlternatives(rates, { supplierId: 'main', serviceType: 'hotel', cost: 100 }, usd, []);
    expect(out.map((s) => [s.name, s.delta, s.near])).toEqual([
      ['Novotel Hà Nội', 4, true],
      ['Sheraton West', 30, false],
      ['Hanoi Pearl', -30, false],
    ]);
  });

  it('không gợi ý lại lựa chọn đã thêm', () => {
    const out = suggestAlternatives(rates, { supplierId: 'main', serviceType: 'hotel', cost: 100 }, usd, [
      'novotel hà nội',
    ]);
    expect(out.map((s) => s.name)).not.toContain('Novotel Hà Nội');
  });

  it('dòng chính chưa rõ hạng → không lọc hạng', () => {
    const out = suggestAlternatives(rates, { supplierId: null, serviceType: 'hotel', cost: 100 }, usd, []);
    expect(out.map((s) => s.name)).toContain('Lotte');
  });

  it('tên khách sạn bỏ phần hạng phòng', () => {
    expect(rateName(rates[1])).toBe('Novotel Hà Nội');
  });
});
