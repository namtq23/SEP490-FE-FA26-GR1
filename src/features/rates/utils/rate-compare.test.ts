import { describe, expect, it } from 'vitest';
import type { RateEntry } from '../services/rate.types';
import {
  approxOther,
  buildCompareRows,
  cheapestIndices,
  compareBlockReason,
  toggleCompare,
  validityFlag,
} from './rate-compare';

function entry(id: string, net: number, extra: Partial<RateEntry> = {}): RateEntry {
  return {
    cellId: id,
    sheetId: 'sh',
    sheetVersion: 1,
    supplierId: `sup-${id}`,
    supplierName: id,
    serviceItemId: `svc-${id}`,
    serviceCode: 'DLX',
    serviceName: 'Deluxe',
    serviceType: 'hotel',
    regionId: 'rg-dn',
    segmentId: 'seg-ea',
    seasonId: 'ss',
    contractId: 'ct',
    contractCode: 'CT-1',
    contractValidTo: '2027-09-30',
    currency: 'VND',
    net,
    commonPrice: net,
    offerPrice: null,
    singleSupplement: null,
    focPolicy: null,
    extraKmPrice: null,
    validFrom: '2026-10-01',
    validTo: '2026-12-19',
    validity: 'valid',
    ...extra,
  };
}

describe('Kho giá — quy đổi và so sánh', () => {
  it('≈USD theo tỷ giá 26.000 (cent), USD → ≈VND', () => {
    expect(approxOther(3_640_000, 'VND')).toEqual({ value: 140, currency: 'USD' });
    expect(approxOther(4_480_000, 'VND')).toEqual({ value: 172.31, currency: 'USD' });
    expect(approxOther(14.5, 'USD', 26_000)).toEqual({ value: 377_000, currency: 'VND' });
  });

  it('khay so sánh tối đa 3; bỏ chọn được', () => {
    let s = toggleCompare([], 'a');
    s = toggleCompare(s, 'b');
    s = toggleCompare(s, 'c');
    expect(toggleCompare(s, 'd')).toEqual(['a', 'b', 'c']);
    expect(toggleCompare(s, 'b')).toEqual(['a', 'c']);
  });

  it('chỉ so sánh ≥2 mục cùng loại', () => {
    expect(compareBlockReason([entry('a', 1)])).toBe('Chọn ít nhất 2 mục để so sánh');
    expect(compareBlockReason([entry('a', 1), entry('b', 2, { serviceType: 'vehicle' })])).toBe(
      'Chỉ so sánh các mục cùng loại dịch vụ',
    );
    expect(compareBlockReason([entry('a', 1), entry('b', 2)])).toBeNull();
  });

  it('ô rẻ nhất mỗi dòng (hoà thì tất cả, cần ≥2 giá trị)', () => {
    expect(cheapestIndices([3, 1, 2])).toEqual([1]);
    expect(cheapestIndices([1, null, 1])).toEqual([0, 2]);
    expect(cheapestIndices([null, 5])).toEqual([]);
  });

  it('bảng cạnh nhau: NET rẻ nhất, PT đơn, hiệu lực', () => {
    const rows = buildCompareRows(
      [
        entry('furama', 3_640_000, { singleSupplement: 1_200_000, starTierId: 'st-5i' }),
        entry('novotel', 1_950_000, { singleSupplement: 800_000, starTierId: 'st-4' }),
        entry('mtdn', 1_560_000, { singleSupplement: 650_000, starTierId: 'st-4' }),
      ],
      { segmentName: () => 'Đông Á', starTierName: (id) => (id === 'st-4' ? '4★' : '5★') },
    );
    const net = rows.find((r) => r.key === 'net')!;
    expect(net.label).toBe('NET (VND/phòng/đêm)');
    expect(net.cells.map((c) => c.text)).toEqual(['3.640.000', '1.950.000', '1.560.000']);
    expect(net.cheapest).toEqual([2]);
    expect(rows.find((r) => r.key === 'ss')!.cheapest).toEqual([2]);
    expect(rows.find((r) => r.key === 'star')!.cells[0].text).toBe('5★');
    expect(rows.find((r) => r.key === 'validity')!.cells[0].text).toBe('01/10–19/12/2026 · Còn hiệu lực');
  });

  it('cờ dòng khi giá chưa áp dụng / hết hiệu lực vào ngày dùng', () => {
    expect(validityFlag({ validity: 'upcoming' }, '2026-12-12')).toBe('Chưa áp dụng vào 12/12');
    expect(validityFlag({ validity: 'expired' }, '2026-12-12')).toBe('Hết hiệu lực trước 12/12');
    expect(validityFlag({ validity: 'valid' }, '2026-12-12')).toBeNull();
  });
});
