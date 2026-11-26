import { describe, expect, it } from 'vitest';
import type { PricingRule } from '@/features/quotes/utils/pricing.types';
import { buildPeekMatrix, peekColumns, peekReference, peekRules } from './price-peek';
import { rateEntry } from './rate-fixtures';

const prev = {
  sheetId: 'sh-25',
  seasonId: 'ss-td25',
  validFrom: '2025-10-01',
  validTo: '2025-12-19',
  validity: 'expired' as const,
};

describe('Xem nhanh NCC (PricePeek)', () => {
  it('ma trận mùa áp dụng cho ngày dùng + % so với mùa trước', () => {
    const m = buildPeekMatrix([
      rateEntry('c1', 2_240_000, { serviceItemId: 'dlx' }),
      rateEntry('c2', 3_000_000, { serviceItemId: 'ste', serviceName: 'Suite' }),
      rateEntry('p1', 2_000_000, { ...prev, serviceItemId: 'dlx' }),
      rateEntry('u1', 2_800_000, {
        sheetId: 'sh-tet',
        validity: 'upcoming',
        validFrom: '2026-12-20',
        validTo: '2027-01-05',
        serviceItemId: 'dlx',
      }),
    ])!;
    expect(m.current.sheetId).toBe('sh-1');
    expect(m.previous?.sheetId).toBe('sh-25');
    expect(m.rows.map((r) => r.serviceItemId)).toEqual(['dlx', 'ste']);
    expect(m.rows[0].cells['seg-ea']).toMatchObject({ previousNet: 2_000_000, deltaPct: 12 });
    expect(m.rows[1].cells['seg-ea'].deltaPct).toBeNull();
  });

  it('E1-04: ô giá Mọi phân khúc có cột giá riêng; phân khúc không có ô giá thì không có cột', () => {
    const segments = [
      { id: 'seg-ea', name: 'Đông Á' },
      { id: 'seg-tw', name: 'Đài Loan' },
    ];
    const shared = buildPeekMatrix([
      rateEntry('a1', 510_000, { serviceItemId: 'adult', segmentId: 'all' }),
      rateEntry('a2', 280_000, { serviceItemId: 'child', serviceName: 'Trẻ em', segmentId: 'all' }),
    ])!;
    expect(peekColumns(shared, segments)).toEqual([{ id: 'all', name: 'Mọi phân khúc' }]);
    expect(shared.rows.find((r) => r.serviceItemId === 'adult')!.cells.all.entry.net).toBe(510_000);
    const mixed = buildPeekMatrix([
      rateEntry('m1', 100, { serviceItemId: 'dlx', segmentId: 'all' }),
      rateEntry('m2', 90, { serviceItemId: 'dlx', segmentId: 'seg-ea' }),
    ])!;
    expect(peekColumns(mixed, segments).map((c) => c.id)).toEqual(['all', 'seg-ea']);
    const segmented = buildPeekMatrix([rateEntry('s1', 90, { serviceItemId: 'dlx' })])!;
    expect(peekColumns(segmented, segments).map((c) => c.id)).toEqual(['seg-ea']);
  });

  it('E1-04: dòng chỉ có giá Đông Á vẫn có FOC / PT đơn khi cột đầu là Mọi phân khúc', () => {
    const segments = [{ id: 'seg-ea', name: 'Đông Á' }];
    const m = buildPeekMatrix([
      rateEntry('s1', 500_000, { serviceItemId: 'shared', serviceName: 'Giá chung', segmentId: 'all' }),
      rateEntry('e1', 90, {
        serviceItemId: 'ea-only',
        serviceName: 'Chỉ Đông Á',
        singleSupplement: 20,
        focPolicy: { paid: 15, free: 1 },
      }),
    ])!;
    const cols = peekColumns(m, segments);
    const refSeg = cols[0]!.id;
    expect(refSeg).toBe('all');
    const eaOnly = m.rows.find((r) => r.serviceItemId === 'ea-only')!;
    expect(peekReference(eaOnly, cols, refSeg)).toMatchObject({ singleSupplement: 20, focPolicy: { paid: 15, free: 1 } });
    const shared = m.rows.find((r) => r.serviceItemId === 'shared')!;
    expect(peekReference(shared, cols, refSeg)?.net).toBe(500_000);
    // Phân khúc đang xem được ưu tiên khi dòng có ô ở đó.
    expect(peekReference(eaOnly, cols, 'seg-ea')?.net).toBe(90);
  });

  it('không có mùa hiệu lực → mùa gần nhất (hết hiệu lực), không có mùa trước', () => {
    const m = buildPeekMatrix([rateEntry('p1', 2_000_000, { ...prev })])!;
    expect(m.current.validity).toBe('expired');
    expect(m.previous).toBeNull();
    expect(buildPeekMatrix([])).toBeNull();
  });

  const base: Omit<PricingRule, 'id' | 'name' | 'kind' | 'source' | 'conditions'> = {
    value: { mode: 'percent', amount: 15 },
    serviceTypes: ['hotel'],
    validFrom: '2026-01-01',
    validTo: '2026-12-31',
    enabled: true,
  };
  const rules: PricingRule[] = [
    {
      ...base,
      id: 'weekend',
      name: 'Cuối tuần +15%',
      kind: 'surcharge',
      source: 'rule',
      conditions: [{ attribute: 'weekday', operator: 'in', values: ['6'] }],
    },
    {
      ...base,
      id: 'group',
      name: 'Đoàn ≥16 −5%',
      kind: 'discount',
      source: 'rule',
      conditions: [{ attribute: 'group_size', operator: 'gte', value: 16 }],
    },
    {
      ...base,
      id: 'exc',
      name: 'Furama cuối tuần +12%',
      kind: 'surcharge',
      source: 'exception',
      supplierId: 'sup-fur',
      conditions: [],
    },
    {
      ...base,
      id: 'other',
      name: 'Ngoại lệ NCC khác',
      kind: 'discount',
      source: 'exception',
      supplierId: 'sup-x',
      conditions: [],
    },
    {
      ...base,
      id: 'veh',
      name: 'Xe lễ',
      kind: 'surcharge',
      source: 'rule',
      serviceTypes: ['vehicle'],
      conditions: [],
    },
    { ...base, id: 'off', name: 'Đã tắt', kind: 'surcharge', source: 'rule', enabled: false, conditions: [] },
  ];

  it('quy tắc áp vào ngày dùng: ngoại lệ NCC thắng quy tắc chung cùng loại; điều kiện theo đoàn là "tuỳ"', () => {
    const subject = { serviceType: 'hotel' as const, supplierId: 'sup-fur', regionId: 'rg-dn' };
    // 12/12/2026 là Thứ Bảy.
    const sat = peekRules(rules, subject, '2026-12-12', []);
    expect(sat.map((r) => r.rule.id)).toEqual(['exc', 'group']);
    expect(sat[1].pending).toHaveLength(1);
    const other = peekRules(rules, { ...subject, supplierId: 'sup-nov' }, '2026-12-12', []);
    expect(other.map((r) => r.rule.id)).toEqual(['weekend', 'group']);
    const fri = peekRules(rules, { ...subject, supplierId: 'sup-nov' }, '2026-12-11', []);
    expect(fri.map((r) => r.rule.id)).toEqual(['group']);
  });
});
