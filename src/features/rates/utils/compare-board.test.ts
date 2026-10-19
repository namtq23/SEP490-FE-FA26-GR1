import { describe, expect, it } from 'vitest';
import {
  buildBoardRows,
  compareItemOf,
  MAX_BOARD,
  sameType,
  toggleBoardItem,
  type BoardColumn,
} from './compare-board';
import { rateEntry } from './rate-fixtures';

function col(
  id: string,
  net: number,
  extra: Parameters<typeof rateEntry>[2] = {},
  info: Partial<BoardColumn> = {},
) {
  const entry = rateEntry(id, net, {
    supplierId: `sup-${id}`,
    supplierName: id,
    serviceItemId: id,
    ...extra,
  });
  return { item: compareItemOf(entry), entry, ...info } satisfies BoardColumn;
}

describe('Bảng so sánh Kho giá (tối đa 4)', () => {
  it('tối đa 4 mục; mục thứ 5 không thêm được; bỏ chọn được', () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map((id) => col(id, 1).item);
    let picked = items.slice(0, 4).reduce((acc, i) => toggleBoardItem(acc, i), [] as typeof items);
    expect(MAX_BOARD).toBe(4);
    expect(picked).toHaveLength(4);
    expect(toggleBoardItem(picked, items[4])).toHaveLength(4);
    picked = toggleBoardItem(picked, items[1]);
    expect(picked.map((i) => i.serviceItemId)).toEqual(['a', 'c', 'd']);
  });

  it('khác loại dịch vụ → hiện dạng thẻ', () => {
    expect(sameType([{ serviceType: 'hotel' }, { serviceType: 'hotel' }])).toBe(true);
    expect(sameType([{ serviceType: 'hotel' }, { serviceType: 'vehicle' }])).toBe(false);
  });

  it('4 khách sạn: ô tốt nhất mỗi dòng (NET, PT đơn, FOC, hiệu lực, hạng sao, khảo sát)', () => {
    const cols = [
      col(
        'furama',
        3_250_000,
        { validity: 'expired', singleSupplement: 700_000, focPolicy: { paid: 15, free: 1 } },
        { stars: 5, starTierName: '5★ quốc tế', surveyScore: 4.3, regionName: 'Đà Nẵng' },
      ),
      col(
        'novotel',
        1_950_000,
        { singleSupplement: 800_000, focPolicy: { paid: 20, free: 1 } },
        { stars: 4, starTierName: '4★', surveyScore: 4.1, regionName: 'Đà Nẵng' },
      ),
      col(
        'mtdn',
        1_560_000,
        { singleSupplement: 650_000, focPolicy: { paid: 15, free: 1 } },
        { stars: 4, starTierName: '4★', surveyScore: 3.6, regionName: 'Đà Nẵng' },
      ),
      col(
        'sala',
        1_560_000,
        { singleSupplement: 900_000, focPolicy: null },
        { stars: 4, starTierName: '4★', surveyScore: null, regionName: 'Đà Nẵng' },
      ),
    ];
    const rows = buildBoardRows(cols);
    const row = (k: string) => rows.find((r) => r.key === k)!;
    expect(rows.map((r) => r.key)).toEqual([
      'net',
      'ss',
      'foc',
      'validity',
      'star',
      'survey',
      'region',
      'contract',
    ]);
    // Furama rẻ hơn mùa cũ nhưng hết hiệu lực → không tính; hoà 1.560.000 → cả hai.
    expect(row('net').best).toEqual([2, 3]);
    expect(row('net').cells[1]).toEqual({ money: { value: 1_950_000, currency: 'VND' }, usd: 75 });
    expect(row('ss').best).toEqual([2]);
    expect(row('foc').best).toEqual([0, 2]);
    expect(row('foc').cells[3].text).toBe('—');
    expect(row('validity').best).toEqual([1, 2, 3]);
    expect(row('validity').cells[0].text).toBe('Hết hiệu lực');
    expect(row('star').best).toEqual([0]);
    expect(row('survey').best).toEqual([0]);
    expect(row('survey').cells[0].text).toBe('4,30/5');
    expect(row('region').best).toEqual([]);
  });

  it('mục chưa có giá phân khúc đang so: "—", không đánh dấu', () => {
    const a = col('a', 1_000_000);
    const rows = buildBoardRows([a, { ...col('b', 0), entry: null }]);
    expect(rows[0].cells[1].text).toBe('—');
    expect(rows[0].best).toEqual([]);
    expect(rows.find((r) => r.key === 'validity')!.cells[1].text).toBe('Chưa có giá');
  });

  it('mọi cột hoà nhau → không đánh dấu tốt nhất', () => {
    const rows = buildBoardRows([
      col('a', 1_000_000, { focPolicy: { paid: 15, free: 1 } }),
      col('b', 1_000_000, { focPolicy: { paid: 15, free: 1 } }),
    ]);
    expect(rows.find((r) => r.key === 'net')!.best).toEqual([]);
    expect(rows.find((r) => r.key === 'foc')!.best).toEqual([]);
  });

  it('xe: dòng Km phát sinh thay PT đơn/FOC', () => {
    const rows = buildBoardRows([
      col('v1', 2_400_000, { serviceType: 'vehicle', extraKmPrice: 12_000 }),
      col('v2', 2_300_000, { serviceType: 'vehicle', extraKmPrice: 15_000 }),
    ]);
    expect(rows.map((r) => r.key)).toEqual(['net', 'km', 'validity', 'survey', 'region', 'contract']);
    expect(rows[1].best).toEqual([0]);
  });
});
