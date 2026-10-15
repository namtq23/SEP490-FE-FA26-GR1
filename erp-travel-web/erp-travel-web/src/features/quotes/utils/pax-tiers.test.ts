import { describe, expect, it } from 'vitest';
import { buildSeed } from '@/mocks/seed';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { computeQuotation } from './pricing';
import { ctxWith, hotel, makeItem, makeQuote, rateChoice } from './pricing.fixtures';
import { computeTierTable, focForPaying, tierQuote, validateTiers, type VehicleChoices } from './pax-tiers';

const AT = '2026-10-06T08:00:00.000Z';

const bus = (cellId: string, seats: number, net: number) =>
  rateChoice({ cellId, serviceItemId: `svc-${seats}`, seats, net });

function quote() {
  return makeQuote([
    makeItem({
      id: 'bus',
      serviceType: 'vehicle',
      supplierId: 'sup-vtr',
      serviceName: 'Sân bay Nội Bài – Hà Nội',
      serviceItemId: 'svc-29',
      sourceCellId: 'c29',
      quantity: 1,
      quotedUnitUsd: 84,
      snapshot: {
        currency: 'VND',
        net: 1_950_000,
        focPolicy: null,
        singleSupplement: null,
        extraKmPrice: 0,
        capturedAt: '',
      },
    }),
    makeItem({
      id: 'dinner',
      quantity: 21,
      snapshot: {
        currency: 'USD',
        net: 12,
        focPolicy: { paid: 15, free: 1 },
        singleSupplement: null,
        extraKmPrice: null,
        capturedAt: '',
      },
    }),
    hotel('ic', 2_600_000, {
      quantity: 11,
      rooms: 11,
      nights: 2,
      snapshot: {
        currency: 'VND',
        net: 2_600_000,
        focPolicy: { paid: 15, free: 1 },
        singleSupplement: null,
        extraKmPrice: null,
        capturedAt: '',
      },
    }),
  ]);
}

const full: VehicleChoices = {
  bus: [bus('c16', 16, 1_300_000), bus('c29', 29, 1_950_000), bus('c45', 45, 2_600_000)],
};

describe('Bậc số khách (CAP-23)', () => {
  it('FOC đoàn 1 / 15 khách trả tiền', () => {
    expect([10, 14, 15, 29, 30].map((n) => focForPaying(n, 15))).toEqual([0, 0, 1, 1, 2]);
  });

  it('bậc 10: 10 người → 5 phòng × 2 đêm, FOC NCC tính lại; ăn theo người; xe xuống 16 chỗ', () => {
    const { quote: q, notes } = tierQuote(quote(), 10, full, AT);
    expect(q).toMatchObject({ pax: 10, groupFoc: 0 });
    const by = new Map(q.items.map((i) => [i.id, i]));
    expect(by.get('ic')).toMatchObject({ rooms: 5, quantity: 10, focQty: null });
    expect(by.get('dinner')!.quantity).toBe(10);
    expect(by.get('bus')).toMatchObject({ sourceCellId: 'c16', quotedUnitUsd: null });
    expect(notes).toEqual([expect.objectContaining({ code: 'vehicle_resized', message: 'xe 29 → 16 chỗ' })]);
    // FOC NCC 15+1 không còn ở 10 phòng-đêm / 10 suất.
    const calc = computeQuotation(q, ctxWith());
    expect(calc.items.find((c) => c.itemId === 'ic')!.focQty).toBe(0);
  });

  it('bậc 30: 30 + 2 FOC + HDV = 33 → xe 45 chỗ; 16 phòng', () => {
    const { quote: q, notes } = tierQuote(quote(), 30, full, AT);
    expect(q.groupFoc).toBe(2);
    expect(q.items.find((i) => i.id === 'bus')!.sourceCellId).toBe('c45');
    expect(q.items.find((i) => i.id === 'ic')!.rooms).toBe(16);
    expect(notes[0].message).toBe('xe 29 → 45 chỗ');
  });

  it('không có giá xe lớn hơn → giữ xe và gắn cờ; không có xe nhỏ hơn → ghi chú', () => {
    const only29: VehicleChoices = { bus: [bus('c29', 29, 1_950_000)] };
    expect(tierQuote(quote(), 30, only29, AT).notes[0]).toMatchObject({
      code: 'vehicle_over_capacity',
      tone: 'warning',
    });
    expect(tierQuote(quote(), 10, only29, AT).notes[0]).toMatchObject({
      code: 'vehicle_no_smaller',
      message: 'chưa có giá xe 16 chỗ cùng tuyến — giữ xe 29 chỗ',
    });
  });

  it('bảng bậc × phương án: xe chia cho ít khách hơn → giá/pax cao hơn; cờ dưới sàn từng ô', () => {
    const rows = computeTierTable(quote(), ctxWith([], 12), full, AT);
    expect(rows.map((r) => [r.paying, r.foc])).toEqual([
      [10, 0],
      [15, 1],
      [20, 1],
      [25, 1],
    ]);
    const prices = rows.map((r) => r.cells[0].pricePerPaxUsd);
    expect(prices[0]).toBeGreaterThan(prices[3]);
    expect(rows.every((r) => r.cells.every((c) => typeof c.belowFloor === 'boolean'))).toBe(true);
  });

  it('danh sách bậc: tăng dần, không chồng, tối đa 6', () => {
    expect(
      validateTiers([
        { min: 10, max: 14 },
        { min: 15, max: 19 },
      ]),
    ).toBeNull();
    expect(
      validateTiers([
        { min: 10, max: 15 },
        { min: 15, max: 19 },
      ]),
    ).toMatch(/chồng/);
    expect(validateTiers([{ min: 12, max: 10 }])).toMatch(/phải ≥/);
    expect(validateTiers([])).toMatch(/ít nhất/);
  });
});

describe('BG-2026-0142 theo bậc', () => {
  const db = buildSeed();
  const q = db.quotations.find((x) => x.code === 'BG-2026-0142')!;
  const ctx = buildPricingContext({
    rules: db.rules,
    exceptions: db.exceptions,
    sharedRules: db.sharedRules,
    seasons: db.seasons,
    onDate: q.departureDate,
  });

  it('bậc 20–24 (20 + 1 FOC) = giá hiện tại 507,50 US$/pax của phương án A', () => {
    const rows = computeTierTable(q, ctx, {}, AT);
    const t20 = rows.find((r) => r.paying === 20)!;
    expect(t20.foc).toBe(1);
    expect(t20.cells.find((c) => c.code === 'A')!.pricePerPaxUsd).toBe(507.5);
    expect(t20.cells.map((c) => c.code)).toEqual(['A', 'B']);
  });
});
