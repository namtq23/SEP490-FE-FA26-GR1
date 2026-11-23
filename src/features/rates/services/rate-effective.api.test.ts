import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { parseGroupContext } from '../hooks/use-effective-rates';
import { getEffectiveRates } from './rate-effective.api';

afterEach(() => vi.restoreAllMocks());

const ctx = { startDate: '2027-01-22', nights: 2, payingGuestCount: 31, segmentId: '3' };
const item = (priceId: number, effectiveUnitPrice: number) => ({
  priceId,
  currencyCode: 'USD',
  netPrice: 140,
  effectiveUnitPrice,
  adjustmentTotal: effectiveUnitPrice - 140,
  adjustments: [],
  warnings: [],
});

describe('getEffectiveRates (UC-K01)', () => {
  it('gửi ngữ cảnh đoàn và đổi kết quả thành map theo cellId', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ items: [item(10, 143.5), item(11, 133)] });
    const map = await getEffectiveRates(['10', '11'], ctx);
    expect(post).toHaveBeenCalledWith('/prices/repository/effective', {
      priceIds: [10, 11],
      startDate: '2027-01-22',
      nights: 2,
      payingGuestCount: 31,
      marketSegmentId: 3,
    });
    expect(map.get('10')).toMatchObject({ cellId: '10', net: 140, effective: 143.5, adjustmentTotal: 3.5 });
    expect(map.get('11')?.effective).toBe(133);
  });

  it('bỏ id sai dạng và trùng, không gọi API khi không còn id', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ items: [] });
    expect((await getEffectiveRates(['x', '0', ''], ctx)).size).toBe(0);
    expect(post).not.toHaveBeenCalled();
    await getEffectiveRates(['5', '5'], { ...ctx, segmentId: 'all' });
    expect(post.mock.calls[0]![1]).toMatchObject({ priceIds: [5], marketSegmentId: undefined });
  });

  it('chia lô 100 ô giá mỗi lần gọi', async () => {
    const post = vi.spyOn(httpClient, 'post').mockImplementation(async (_url, body) => ({
      items: (body as { priceIds: number[] }).priceIds.map((id) => item(id, 100)),
    }));
    const ids = Array.from({ length: 230 }, (_, i) => String(i + 1));
    const map = await getEffectiveRates(ids, ctx);
    expect(map.size).toBe(230);
    expect(post.mock.calls.map(([, b]) => (b as { priceIds: number[] }).priceIds.length)).toEqual([
      100, 100, 30,
    ]);
  });

  it('bỏ ô không có NET và báo lỗi khi dữ liệu sai định dạng', async () => {
    vi.spyOn(httpClient, 'post').mockResolvedValueOnce({ items: [{ ...item(1, 1), netPrice: null }] });
    expect((await getEffectiveRates(['1'], ctx)).size).toBe(0);
    vi.spyOn(httpClient, 'post').mockResolvedValueOnce({ items: 'bad' });
    await expect(getEffectiveRates(['1'], ctx)).rejects.toThrow('không đúng định dạng');
  });

  it('để lỗi API hiện ra, không nuốt', async () => {
    vi.spyOn(httpClient, 'post').mockRejectedValue(new Error('403'));
    await expect(getEffectiveRates(['1'], ctx)).rejects.toThrow('403');
  });
});

describe('parseGroupContext', () => {
  const base = { startDate: '2027-01-22', nights: '', pax: '' };

  it('để trống cả hai thì chưa tính giá thực', () => {
    expect(parseGroupContext(base)).toBeNull();
    expect(parseGroupContext({ ...base, nights: '  ', pax: ' ' })).toBeNull();
  });

  it('điền một trong hai thì ô còn lại coi như 1', () => {
    expect(parseGroupContext({ ...base, nights: '2' })).toMatchObject({ nights: 2, payingGuestCount: 1 });
    expect(parseGroupContext({ ...base, pax: '31' })).toMatchObject({ nights: 1, payingGuestCount: 31 });
  });

  it('mang theo ngày đi và phân khúc', () => {
    expect(parseGroupContext({ ...base, nights: '3', pax: '20', segmentId: '4' })).toEqual({
      startDate: '2027-01-22',
      nights: 3,
      payingGuestCount: 20,
      segmentId: '4',
    });
  });

  it.each([
    ['0', '5'],
    ['-1', '5'],
    ['1.5', '5'],
    ['abc', '5'],
    ['61', '5'],
    ['2', '0'],
    ['2', '1001'],
  ])('từ chối số đêm %s / số khách %s', (nights, pax) => {
    expect(parseGroupContext({ ...base, nights, pax })).toBeNull();
  });
});
