import { describe, expect, it } from 'vitest';
import type { QuotationItem } from '../../services/quotation.types';
import { matchesTier, offTierHotels, referenceTiers, tierCounts } from './star-filter';

const rate = (supplierId: string, starTierId?: string, serviceType: 'hotel' | 'vehicle' = 'hotel') => ({
  supplierId,
  starTierId,
  serviceType,
});
const item = (dayNo: number, supplierId: string, serviceType = 'hotel') =>
  ({ dayNo, supplierId, serviceType }) as QuotationItem;

const rates = [
  rate('h4a', 't4'),
  rate('h4b', 't4'),
  rate('h5', 't5'),
  rate('h3', 't3'),
  rate('x', undefined, 'vehicle'),
];

describe('referenceTiers', () => {
  it('ưu tiên hạng khách sạn đã có ở cùng ngày', () => {
    const items = [item(1, 'h4a'), item(2, 'h5')];
    expect([...referenceTiers(items, 1, rates)]).toEqual(['t4']);
  });
  it('ngày chưa có khách sạn → hạng của mọi khách sạn trong báo giá', () => {
    expect([...referenceTiers([item(2, 'h5')], 1, rates)]).toEqual(['t5']);
  });
  it('chưa có khách sạn nào → rỗng (không lọc)', () => {
    expect(referenceTiers([item(1, 'x', 'vehicle')], 1, rates).size).toBe(0);
  });
});

describe('tierCounts / matchesTier', () => {
  it('đếm theo hạng, chỉ khách sạn', () => {
    expect(tierCounts(rates)).toEqual([
      { id: 't4', count: 2 },
      { id: 't5', count: 1 },
      { id: 't3', count: 1 },
    ]);
  });
  it('lọc hạng không ảnh hưởng dịch vụ khác; bộ lọc rỗng = mọi hạng', () => {
    const filter = new Set(['t4']);
    expect(rates.filter((r) => matchesTier(r, filter)).map((r) => r.supplierId)).toEqual(['h4a', 'h4b', 'x']);
    expect(rates.filter((r) => matchesTier(r, new Set())).length).toBe(rates.length);
  });
});

describe('offTierHotels', () => {
  it('#175: khách sạn khác hạng với khách sạn đã có bị cảnh báo', () => {
    const picked = [rate('h4b', 't4'), rate('h5', 't5'), rate('x', undefined, 'vehicle')];
    expect(offTierHotels(picked, new Set(['t4'])).map((r) => r.supplierId)).toEqual(['h5']);
    expect(offTierHotels(picked, new Set())).toEqual([]);
  });
});
