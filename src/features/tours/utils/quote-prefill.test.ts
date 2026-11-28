import { describe, expect, it } from 'vitest';
import { readQuotePrefill } from './quote-prefill';

describe('readQuotePrefill', () => {
  it('đọc dữ liệu điền sẵn từ gợi ý chuyến', () => {
    const p = new URLSearchParams(
      'tourRequestId=12&partnerId=7&startDate=2027-01-20&paying=30&foc=2&segmentId=2&markup=12.5&children=3',
    );
    expect(readQuotePrefill(p)).toEqual({
      tourRequestId: 12,
      partnerId: 7,
      startDate: '2027-01-20',
      paying: 30,
      foc: 2,
      segmentId: 2,
      markup: 12.5,
      children: 3,
    });
  });

  it('bỏ giá trị sai hoặc thiếu để form dùng mặc định', () => {
    expect(
      readQuotePrefill(new URLSearchParams('partnerId=abc&startDate=20-01&paying=-1&foc=&markup=x')),
    ).toEqual({
      tourRequestId: null,
      partnerId: undefined,
      startDate: '',
      paying: null,
      foc: null,
      segmentId: null,
      markup: null,
      children: null,
    });
  });
});
