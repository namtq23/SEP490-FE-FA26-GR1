import { describe, expect, it } from 'vitest';
import { defaultRateView, groupRatesBySupplier, pickApplicable } from './rate-grouping';
import { rateEntry } from './rate-fixtures';

const SEGMENTS = ['seg-ea', 'seg-eu'];
const expired = {
  validity: 'expired' as const,
  sheetId: 'sh-old',
  validFrom: '2025-10-01',
  validTo: '2025-12-19',
};

describe('Kho giá Theo NCC — gộp và giá "từ"', () => {
  it('ô áp dụng: Còn hiệu lực > Sắp áp dụng sớm nhất > Hết hiệu lực gần nhất', () => {
    const old = rateEntry('old', 1, { ...expired });
    const older = rateEntry('older', 1, { ...expired, validTo: '2024-12-19' });
    const soon = rateEntry('soon', 1, { validity: 'upcoming', validFrom: '2026-12-20' });
    const later = rateEntry('later', 1, { validity: 'upcoming', validFrom: '2027-02-01' });
    const now = rateEntry('now', 1);
    expect(pickApplicable([old, soon, now])?.cellId).toBe('now');
    expect(pickApplicable([later, old, soon])?.cellId).toBe('soon');
    expect(pickApplicable([older, old])?.cellId).toBe('old');
    expect(pickApplicable([])).toBeUndefined();
  });

  it('1 dòng / NCC, giá NET thấp nhất theo từng phân khúc (so theo USD)', () => {
    const entries = [
      rateEntry('a-dlx-ea', 3_250_000, { serviceItemId: 'a-dlx' }),
      rateEntry('a-dlx-eu', 3_380_000, { serviceItemId: 'a-dlx', segmentId: 'seg-eu' }),
      rateEntry('a-ste-ea', 5_100_000, { serviceItemId: 'a-ste', serviceName: 'Suite' }),
      rateEntry('a-ste-eu', 3_100_000, { serviceItemId: 'a-ste', serviceName: 'Suite', segmentId: 'seg-eu' }),
      rateEntry('b-sup-ea', 1_950_000, {
        supplierId: 'sup-b',
        supplierName: 'NCC B',
        serviceItemId: 'b-sup',
      }),
    ];
    const groups = groupRatesBySupplier(entries, { segmentIds: SEGMENTS, onlyValid: true });
    expect(groups.map((g) => g.supplierName)).toEqual(['NCC A', 'NCC B']);
    const a = groups[0];
    expect(a.items.map((i) => i.serviceName)).toEqual(['Deluxe', 'Suite']);
    expect(a.lowest['seg-ea']?.entry.cellId).toBe('a-dlx-ea');
    expect(a.lowest['seg-eu']?.entry.cellId).toBe('a-ste-eu');
    expect(a.lowest['seg-ea']?.usd).toBe(125);
    expect(groups[1].lowest['seg-eu']).toBeNull();
  });

  it('mỗi mục × phân khúc lấy ô hiệu lực vào ngày dùng, không lấy mùa cũ', () => {
    const groups = groupRatesBySupplier(
      [
        rateEntry('old', 2_000_000, { ...expired, serviceItemId: 'x' }),
        rateEntry('cur', 2_400_000, { serviceItemId: 'x' }),
      ],
      { segmentIds: SEGMENTS, onlyValid: true },
    );
    expect(groups[0].items).toHaveLength(1);
    expect(groups[0].items[0].bySegment['seg-ea'].cellId).toBe('cur');
    expect(groups[0].hasValid).toBe(true);
  });

  it('NCC chỉ có giá hết hiệu lực: vẫn liệt kê sau cùng, giá "từ" trống khi bật Chỉ còn hiệu lực', () => {
    const entries = [
      rateEntry('fur', 3_250_000, {
        ...expired,
        supplierId: 'sup-fur',
        supplierName: 'Furama',
        serviceItemId: 'f',
      }),
      rateEntry('zz', 1_000_000, { supplierId: 'sup-z', supplierName: 'Zeta', serviceItemId: 'z' }),
    ];
    const on = groupRatesBySupplier(entries, { segmentIds: SEGMENTS, onlyValid: true });
    expect(on.map((g) => g.supplierName)).toEqual(['Zeta', 'Furama']);
    expect(on[1].hasValid).toBe(false);
    expect(on[1].lowest['seg-ea']).toBeNull();
    expect(on[1].fallback?.cellId).toBe('fur');
    expect(on[1].items[0].primary.validity).toBe('expired');
    const off = groupRatesBySupplier(entries, { segmentIds: SEGMENTS, onlyValid: false });
    expect(off[1].lowest['seg-ea']?.entry.cellId).toBe('fur');
  });

  it('phân khúc tham chiếu quyết định ô đại diện và thứ tự mục', () => {
    const entries = [
      rateEntry('d-ea', 3_000_000, { serviceItemId: 'd' }),
      rateEntry('d-eu', 1_000_000, { serviceItemId: 'd', segmentId: 'seg-eu', singleSupplement: 500_000 }),
      rateEntry('s-ea', 2_000_000, { serviceItemId: 's' }),
      rateEntry('s-eu', 2_000_000, { serviceItemId: 's', segmentId: 'seg-eu' }),
    ];
    const g = groupRatesBySupplier(entries, {
      segmentIds: SEGMENTS,
      onlyValid: true,
      referenceSegmentId: 'seg-eu',
    })[0];
    expect(g.items.map((i) => i.serviceItemId)).toEqual(['d', 's']);
    expect(g.items[0].primary.singleSupplement).toBe(500_000);
  });

  it('mặc định "Theo NCC" khi lọc đúng 1 loại dịch vụ', () => {
    expect(defaultRateView('hotel', 'all')).toBe('supplier');
    expect(defaultRateView('all', 'all')).toBe('cell');
    expect(defaultRateView(undefined, 'all')).toBe('cell');
  });
});
