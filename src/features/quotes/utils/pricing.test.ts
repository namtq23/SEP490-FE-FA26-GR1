import { describe, expect, it } from 'vitest';
import { computeFocQty, formatFocPolicy, parseFocPolicy } from './foc';
import { computeQuotation, emptyTotals, floorGapPerPax, profitOnCostPct } from './pricing';
import { WEEKEND_RULE, ctxWith, hotel, makeItem, makeQuote } from './pricing.fixtures';
import type { PricingRule } from './pricing.types';

/** Báo giá mẫu: ăn tối (USD, FOC 15+1), xe (VND), KS A = IC, KS B = Novotel, thứ Năm 10/12/2026. */
function baseQuote() {
  return makeQuote([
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
    makeItem({
      id: 'bus',
      serviceType: 'vehicle',
      quantity: 1,
      quotedUnitUsd: 84,
      snapshot: {
        currency: 'VND',
        net: 1_950_000,
        focPolicy: null,
        singleSupplement: null,
        extraKmPrice: 18_000,
        capturedAt: '',
      },
    }),
    hotel('ic', 3_068_000, {
      option: 'A',
      quotedUnitUsd: 132,
      starTierId: 'st-5i',
      snapshot: {
        currency: 'VND',
        net: 3_068_000,
        singleSupplement: 1_040_000,
        focPolicy: null,
        extraKmPrice: null,
        capturedAt: '',
      },
    }),
    hotel('novotel', 2_080_000, {
      option: 'B',
      quotedUnitUsd: 92,
      snapshot: {
        currency: 'VND',
        net: 2_080_000,
        singleSupplement: 780_000,
        focPolicy: null,
        extraKmPrice: null,
        capturedAt: '',
      },
    }),
  ]);
}

describe('FOC NCC', () => {
  it('tính số lượng miễn phí theo chính sách 15+1', () => {
    expect(computeFocQty(20, { paid: 15, free: 1 })).toBe(1);
    expect(computeFocQty(11, { paid: 15, free: 1 })).toBe(0);
    expect(computeFocQty(32, { paid: 15, free: 1 })).toBe(2);
    expect(computeFocQty(21, null)).toBe(0);
  });

  it('đọc và hiển thị "15+1" / "1/15"', () => {
    expect(parseFocPolicy('15+1')).toEqual({ paid: 15, free: 1 });
    expect(parseFocPolicy('1/15')).toEqual({ paid: 15, free: 1 });
    expect(parseFocPolicy('abc')).toBeNull();
    expect(formatFocPolicy({ paid: 15, free: 1 }, 'hotel')).toBe('15+1');
    expect(formatFocPolicy({ paid: 15, free: 1 }, 'restaurant')).toBe('1/15');
  });
});

describe('computeQuotation — dòng và tổng', () => {
  it('snapshot, FOC, markup mặc định, thành tiền', () => {
    const calc = computeQuotation(baseQuote(), ctxWith());
    const dinner = calc.items.find((c) => c.itemId === 'dinner')!;
    expect(dinner.focQty).toBe(1);
    expect(dinner.chargeableQty).toBe(20);
    expect(dinner.costUnitUsd).toBe(12);
    expect(dinner.quotedUnitUsd).toBe(13.8); // 12 × (1 + 15%)
    expect(dinner.subtotalCostUsd).toBe(240);
    expect(dinner.subtotalUsd).toBe(276);

    const bus = calc.items.find((c) => c.itemId === 'bus')!;
    expect(bus.costUnitUsd).toBe(75); // 1.950.000 / 26.000
    expect(bus.subtotalUsd).toBe(84);
  });

  it('tổng theo phương án đang chọn, margin% = lãi gộp / doanh thu, giá bán/pax = doanh thu / pax', () => {
    const calc = computeQuotation(baseQuote(), ctxWith());
    expect(calc.totals.totalCostUsd).toBe(1613); // 240 + 75 + 11 × 118
    expect(calc.totals.totalRevenueUsd).toBe(1812); // 276 + 84 + 11 × 132
    expect(calc.totals.grossMarginUsd).toBe(199);
    expect(calc.totals.marginPct).toBeCloseTo((199 / 1812) * 100, 6);
    expect(calc.totals.pricePerPaxUsd).toBe(90.6);
    expect(calc.totals.totalPersons).toBe(21);
    // Phụ thu phòng đơn/pax: 1.040.000 / 26.000 = 40 × 1,15
    expect(calc.totals.singleSupplementPerPaxUsd).toBe(46);

    const optionB = calc.options.find((o) => o.code === 'B')!;
    expect(optionB.totalCostUsd).toBe(1195);
    expect(optionB.totalRevenueUsd).toBe(1372);
    expect(calc.validOptionCount).toBe(2);
  });

  it('đổi tỷ giá → tính lại giá vốn từ snapshot', () => {
    const calc = computeQuotation(makeQuote(baseQuote().items, { exchangeRate: 25000 }), ctxWith());
    expect(calc.items.find((c) => c.itemId === 'bus')!.costUnitUsd).toBe(78);
  });

  it('km phát sinh cộng vào giá vốn và giá bán của dòng xe', () => {
    const quote = baseQuote();
    quote.items = quote.items.map((i) => (i.id === 'bus' ? { ...i, extraKm: 26 } : i));
    const bus = computeQuotation(quote, ctxWith()).items.find((c) => c.itemId === 'bus')!;
    expect(bus.extraKmCostUsd).toBe(18); // 26 × 18.000 / 26.000
    expect(bus.subtotalCostUsd).toBe(93);
    expect(bus.subtotalUsd).toBe(84 + 20.7);
  });
});

describe('Cảnh báo và chặn gửi', () => {
  it('dưới sàn lãi gộp 12% → cảnh báo kèm "cần +x US$/pax", không chặn', () => {
    const calc = computeQuotation(baseQuote(), ctxWith());
    const w = calc.warnings.find((x) => x.code === 'margin_below_floor');
    expect(w?.message).toBe('Lãi gộp 11,0% — dưới sàn 12%');
    expect(calc.floorGapPerPaxUsd).toBe(1.05); // (1613 / 0,88 − 1812) / 20 = 1,0477 → 1,05
    expect(calc.canSend).toBe(true);
  });

  it('không có sàn → không cảnh báo', () => {
    const calc = computeQuotation(baseQuote(), ctxWith([], null));
    expect(calc.warnings.some((w) => w.code === 'margin_below_floor')).toBe(false);
    expect(floorGapPerPax(calc.totals, 20, null)).toBeNull();
  });

  it('ít hơn 2 phương án khách sạn → chặn gửi', () => {
    const quote = baseQuote();
    quote.items = quote.items.filter((i) => i.id !== 'novotel');
    const calc = computeQuotation(quote, ctxWith());
    expect(calc.validOptionCount).toBe(1);
    expect(calc.blockers.map((b) => b.code)).toContain('hotel_options_lt_2');
    expect(calc.canSend).toBe(false);
  });

  it('giá bán/pax < giá vốn/pax → chặn gửi; dòng bán < vốn gắn cờ', () => {
    const quote = baseQuote();
    quote.items = quote.items.map((i) => (i.id === 'ic' ? { ...i, quotedUnitUsd: 50 } : i));
    const calc = computeQuotation(quote, ctxWith());
    expect(calc.blockers.map((b) => b.code)).toContain('sell_below_cost_per_pax');
    expect(calc.items.find((c) => c.itemId === 'ic')!.flags.map((f) => f.code)).toContain('sell_below_cost');
  });

  it('giá hết hiệu lực trước ngày dùng và nguồn rủi ro được gắn cờ', () => {
    const quote = baseQuote();
    quote.items = [
      ...quote.items.map((i) =>
        i.id === 'ic'
          ? {
              ...i,
              snapshot: {
                ...i.snapshot,
                contractCode: 'MTL-2026-03',
                contractValidTo: '2026-10-31',
                validTo: '2026-10-31',
              },
            }
          : i,
      ),
      makeItem({
        id: 'manual',
        source: 'pending_supplier',
        snapshot: {
          currency: 'USD',
          net: 5,
          singleSupplement: null,
          focPolicy: null,
          extraKmPrice: null,
          capturedAt: '',
        },
      }),
    ];
    const calc = computeQuotation(quote, ctxWith());
    const ic = calc.items.find((c) => c.itemId === 'ic')!;
    expect(ic.flags[0].label).toBe('Hết hiệu lực trước ngày dùng');
    expect(ic.flags[0].detail).toBe('HĐ MTL-2026-03 hết hạn 31/10/2026, ngày dùng 10/12/2026');
    expect(calc.items.find((c) => c.itemId === 'manual')!.flags[0].label).toBe('Đang hỏi NCC');
    expect(calc.warnings.filter((w) => w.code === 'line_flag')).toHaveLength(2);
  });

  it('giá sắp áp dụng sau ngày dùng được gắn cờ', () => {
    const quote = baseQuote();
    quote.items = quote.items.map((i) =>
      i.id === 'ic' ? { ...i, snapshot: { ...i.snapshot, validFrom: '2026-12-20' } } : i,
    );
    const ic = computeQuotation(quote, ctxWith()).items.find((c) => c.itemId === 'ic')!;
    expect(ic.flags.map((f) => f.code)).toContain('upcoming_after_use');
  });
});

describe('Quy tắc áp vào báo giá', () => {
  /** Khởi hành Thứ Bảy 12/12/2026 → đêm thứ 7. */
  const saturday = () => makeQuote(baseQuote().items, { departureDate: '2026-12-12' });

  it('phụ thu cuối tuần +15% sinh dòng điều chỉnh 140 → 161 trên KS 4–5★', () => {
    const quote = saturday();
    quote.items = quote.items.map((i) =>
      i.id === 'ic' ? { ...i, snapshot: { ...i.snapshot, net: 3_640_000 } } : i,
    );
    const calc = computeQuotation(quote, ctxWith([WEEKEND_RULE]));
    const ic = calc.items.find((c) => c.itemId === 'ic')!;
    expect(ic.adjustments).toHaveLength(1);
    expect(ic.adjustments[0].unitBeforeUsd).toBe(140);
    expect(ic.adjustments[0].unitAfterUsd).toBe(161);
    expect(ic.adjustments[0].totalUsd).toBe(231); // 11 phòng × 21
    expect(ic.adjustments[0].basis).toBe('đêm Thứ Bảy 12/12');
    expect(calc.totals.adjustmentsUsd).toBe(231);
    expect(calc.appliedRules[0].ruleName).toBe(WEEKEND_RULE.name);
    // Không áp vào ngày thường
    expect(computeQuotation(baseQuote(), ctxWith([WEEKEND_RULE])).totals.adjustmentsUsd).toBe(0);
  });

  it('giá bán mặc định tính trên giá vốn đã gồm phụ thu', () => {
    const quote = saturday();
    quote.items = quote.items.map((i) => (i.id === 'novotel' ? { ...i, quotedUnitUsd: null } : i));
    const novotel = computeQuotation(quote, ctxWith([WEEKEND_RULE])).items.find(
      (c) => c.itemId === 'novotel',
    )!;
    expect(novotel.adjustedCostUnitUsd).toBe(92); // 80 × 1,15
    expect(novotel.quotedUnitUsd).toBe(105.8); // 92 × 1,15
    expect(novotel.flags).toHaveLength(0);
  });

  it('Sale bỏ áp quy tắc (kèm lý do) → dòng gạch, tổng tính lại', () => {
    const quote = saturday();
    quote.ruleDecisions = [
      { itemId: 'ic', ruleId: WEEKEND_RULE.id, enabled: false, reason: 'KS miễn phụ thu cho đoàn' },
    ];
    const calc = computeQuotation(quote, ctxWith([WEEKEND_RULE]));
    const adj = calc.items.find((c) => c.itemId === 'ic')!.adjustments[0];
    expect(adj.enabled).toBe(false);
    expect(adj.disabledReason).toBe('KS miễn phụ thu cho đoàn');
    expect(calc.totals.adjustmentsUsd).toBe(0);
  });

  it('quy tắc riêng NCC cộng dồn với quy tắc chung cùng loại (BE-RUL §10 Q1)', () => {
    const general: PricingRule = {
      ...WEEKEND_RULE,
      id: 'disc-5',
      name: 'Giảm 5%',
      kind: 'discount',
      value: { mode: 'percent', amount: -5 },
      conditions: [],
    };
    const exception: PricingRule = {
      ...general,
      id: 'exc-ic',
      name: 'IC early-bird −8%',
      source: 'exception',
      supplierId: 'sup-ic',
      value: { mode: 'percent', amount: -8 },
    };
    const calc = computeQuotation(baseQuote(), ctxWith([general, exception]));
    const ic = calc.items.find((c) => c.itemId === 'ic')!;
    expect(ic.adjustments.map((a) => a.ruleId)).toEqual(['disc-5', 'exc-ic']);
    // Mỗi quy tắc tính trên giá gốc 118: −5% → 112,10; −8% → 108,56.
    expect(ic.adjustments.map((a) => a.unitAfterUsd)).toEqual([112.1, 108.56]);
    const novotel = calc.items.find((c) => c.itemId === 'novotel')!;
    expect(novotel.adjustments.map((a) => a.ruleId)).toEqual(['disc-5']);
  });

  it('quy tắc FOC áp khi ô giá không ghi FOC; bỏ áp thì không miễn phí', () => {
    const foc: PricingRule = {
      ...WEEKEND_RULE,
      id: 'foc',
      name: 'FOC 15+1',
      kind: 'foc',
      conditions: [],
      focPolicy: { paid: 15, free: 1 },
    };
    const quote = baseQuote();
    quote.items = quote.items.map((i) => (i.id === 'ic' ? { ...i, quantity: 20, rooms: 20 } : i));
    expect(computeQuotation(quote, ctxWith([foc])).items.find((c) => c.itemId === 'ic')!.focQty).toBe(1);
    quote.ruleDecisions = [{ itemId: 'ic', ruleId: 'foc', enabled: false, reason: 'NCC không áp' }];
    expect(computeQuotation(quote, ctxWith([foc])).items.find((c) => c.itemId === 'ic')!.focQty).toBe(0);
  });

  it('quy tắc markup thay markup mặc định khi Sale chưa sửa giá bán', () => {
    const markup: PricingRule = {
      ...WEEKEND_RULE,
      id: 'mk',
      name: 'Markup 20%',
      kind: 'markup',
      serviceTypes: ['restaurant'],
      value: { mode: 'percent', amount: 20 },
      conditions: [{ attribute: 'segment', operator: 'in', values: ['seg-east-asia'] }],
    };
    const dinner = computeQuotation(baseQuote(), ctxWith([markup])).items.find((c) => c.itemId === 'dinner')!;
    expect(dinner.quotedUnitUsd).toBe(14.4);
  });

  it('min-stay mùa cao điểm cảnh báo khi ở ít đêm hơn', () => {
    const minStay: PricingRule = {
      ...WEEKEND_RULE,
      id: 'ms',
      name: 'Min-stay 2 đêm mùa cao điểm',
      kind: 'min_stay',
      minNights: 2,
      conditions: [{ attribute: 'season', operator: 'in', values: ['ss-tet27'] }],
    };
    const peak = makeQuote(baseQuote().items, { departureDate: '2026-12-24' });
    expect(computeQuotation(peak, ctxWith([minStay])).warnings.some((w) => w.code === 'min_stay')).toBe(true);
    expect(
      computeQuotation(baseQuote(), ctxWith([minStay])).warnings.some((w) => w.code === 'min_stay'),
    ).toBe(false);
  });

  it('áp dụng quy tắc phụ thu, giảm giá, FOC và markup cho dịch vụ xe (vehicle)', () => {
    const vehicleSurcharge: PricingRule = {
      ...WEEKEND_RULE,
      id: 'rule-veh-sur',
      name: 'Phụ thu xe cao điểm +10%',
      kind: 'surcharge',
      serviceTypes: ['vehicle'],
      value: { mode: 'percent', amount: 10 },
      conditions: [{ attribute: 'segment', operator: 'in', values: ['seg-east-asia'] }],
    };
    const vehicleFoc: PricingRule = {
      ...WEEKEND_RULE,
      id: 'rule-veh-foc',
      name: 'FOC xe 10+1',
      kind: 'foc',
      serviceTypes: ['vehicle'],
      focPolicy: { paid: 10, free: 1 },
      conditions: [],
    };
    const vehicleMarkup: PricingRule = {
      ...WEEKEND_RULE,
      id: 'rule-veh-mk',
      name: 'Markup xe 20%',
      kind: 'markup',
      serviceTypes: ['vehicle'],
      value: { mode: 'percent', amount: 20 },
      conditions: [],
    };

    const quote = baseQuote();
    // bus: quantity 11, net 1_950_000 VND / 26000 = 75 USD/xe
    quote.items = quote.items.map((i) =>
      i.id === 'bus' ? { ...i, quantity: 11, quotedUnitUsd: null } : i,
    );
    const calc = computeQuotation(quote, ctxWith([vehicleSurcharge, vehicleFoc, vehicleMarkup]));
    const bus = calc.items.find((c) => c.itemId === 'bus')!;

    // FOC 10+1: 11 xe => 1 xe free, 10 xe tính tiền
    expect(bus.focQty).toBe(1);
    expect(bus.chargeableQty).toBe(10);

    // Surcharge 10%: 75 -> 82.5 USD
    expect(bus.adjustments).toHaveLength(1);
    expect(bus.adjustments[0].ruleId).toBe('rule-veh-sur');
    expect(bus.adjustments[0].unitBeforeUsd).toBe(75);
    expect(bus.adjustments[0].unitAfterUsd).toBe(82.5);
    expect(bus.adjustments[0].totalUsd).toBe(75); // 10 chargeable * 7.5

    // Markup 20% trên adjusted cost 82.5 => 99 USD
    expect(bus.adjustedCostUnitUsd).toBe(82.5);
    expect(bus.quotedUnitUsd).toBe(99);
  });

  it('áp dụng quy tắc xe theo đúng vùng miền (quy tắc chọn Miền Bắc/Trung/Nam)', () => {
    const northVehicleRule: PricingRule = {
      ...WEEKEND_RULE,
      id: 'rule-veh-north',
      name: 'Phụ thu xe miền Bắc +15%',
      kind: 'surcharge',
      serviceTypes: ['vehicle'],
      value: { mode: 'percent', amount: 15 },
      conditions: [{ attribute: 'region', operator: 'in', values: ['101'] }],
    };
    const centralVehicleRule: PricingRule = {
      ...WEEKEND_RULE,
      id: 'rule-veh-central',
      name: 'Phụ thu xe miền Trung +5%',
      kind: 'surcharge',
      serviceTypes: ['vehicle'],
      value: { mode: 'percent', amount: 5 },
      conditions: [{ attribute: 'region', operator: 'in', values: ['102'] }],
    };

    const quote = baseQuote();
    // bus 1 ở Hà Nội (rg-hn), bus 2 ở Đà Nẵng (rg-dn)
    quote.items = [
      makeItem({
        id: 'bus-hn',
        serviceType: 'vehicle',
        regionId: 'rg-hn',
        vehicleRegionId: '101',
        quantity: 1,
        quotedUnitUsd: null,
        snapshot: {
          currency: 'VND',
          net: 2_600_000, // 100 USD
          focPolicy: null,
          singleSupplement: null,
          extraKmPrice: null,
          capturedAt: '',
        },
      }),
      makeItem({
        id: 'bus-dn',
        serviceType: 'vehicle',
        regionId: 'rg-dn',
        vehicleRegionId: '102',
        quantity: 1,
        quotedUnitUsd: null,
        snapshot: {
          currency: 'VND',
          net: 2_600_000, // 100 USD
          focPolicy: null,
          singleSupplement: null,
          extraKmPrice: null,
          capturedAt: '',
        },
      }),
    ];

    const calc = computeQuotation(quote, ctxWith([northVehicleRule, centralVehicleRule]));
    const busHn = calc.items.find((c) => c.itemId === 'bus-hn')!;
    const busDn = calc.items.find((c) => c.itemId === 'bus-dn')!;

    // bus-hn chỉ ăn quy tắc miền Bắc (+15%)
    expect(busHn.adjustments).toHaveLength(1);
    expect(busHn.adjustments[0].ruleId).toBe('rule-veh-north');
    expect(busHn.adjustments[0].unitBeforeUsd).toBe(100);
    expect(busHn.adjustments[0].unitAfterUsd).toBe(115);

    // bus-dn chỉ ăn quy tắc miền Trung (+5%)
    expect(busDn.adjustments).toHaveLength(1);
    expect(busDn.adjustments[0].ruleId).toBe('rule-veh-central');
    expect(busDn.adjustments[0].unitBeforeUsd).toBe(100);
    expect(busDn.adjustments[0].unitAfterUsd).toBe(105);
  });
});

describe('Phương án khách sạn', () => {
  it('đêm không có KS riêng của phương án dùng "giống A"', () => {
    const quote = makeQuote([
      hotel('a1', 2_600_000, { dayNo: 1, option: 'A' }),
      hotel('a2', 2_600_000, { dayNo: 2, option: 'A' }),
      hotel('b2', 3_900_000, { dayNo: 2, option: 'B' }),
    ]);
    const calc = computeQuotation(quote, ctxWith());
    const b = calc.options.find((o) => o.code === 'B')!;
    expect(b.complete).toBe(true);
    expect(b.totalCostUsd).toBe(11 * 100 + 11 * 150);
    expect(calc.validOptionCount).toBe(2);
  });

  it('phương án thiếu KS ở một đêm bị gắn cờ và không được đếm', () => {
    const quote = makeQuote([
      hotel('a1', 2_600_000, { dayNo: 1, option: 'A' }),
      hotel('b2', 3_900_000, { dayNo: 2, option: 'B' }),
    ]);
    const calc = computeQuotation(quote, ctxWith());
    expect(calc.options.find((o) => o.code === 'A')!.missingDays).toEqual([2]);
    expect(calc.validOptionCount).toBe(1);
    expect(calc.warnings.some((w) => w.code === 'option_incomplete')).toBe(true);
  });

  it('đêm chưa có khách sạn nào → cảnh báo trong "Kiểm tra trước khi gửi" (không chặn)', () => {
    // Tour 4 đêm, KS chỉ ở Ngày 1 (2 đêm) và Ngày 4 → đêm Ngày 3 trống.
    const quote = makeQuote([
      hotel('a1', 2_600_000, { dayNo: 1, nights: 2, option: 'A' }),
      hotel('b1', 3_900_000, { dayNo: 1, nights: 2, option: 'B' }),
      hotel('a4', 2_600_000, { dayNo: 4, option: 'A' }),
    ]);
    const calc = computeQuotation(quote, ctxWith());
    const w = calc.warnings.find((x) => x.code === 'night_without_hotel');
    expect(w).toMatchObject({ message: 'Chưa có khách sạn cho đêm Ngày 3', dayNo: 3 });
    expect(calc.blockers.some((b) => b.code === 'hotel_options_lt_2')).toBe(false);
  });

  it('mọi đêm có khách sạn → không cảnh báo đêm trống', () => {
    const quote = makeQuote([1, 2, 3, 4].map((d) => hotel(`a${d}`, 2_600_000, { dayNo: d, option: 'A' })));
    expect(computeQuotation(quote, ctxWith()).warnings.some((w) => w.code === 'night_without_hotel')).toBe(
      false,
    );
  });

  it('đổi phương án được chọn cập nhật tổng', () => {
    const quote = makeQuote(baseQuote().items, { selectedOption: 'B' });
    expect(computeQuotation(quote, ctxWith()).totals.totalRevenueUsd).toBe(1372);
  });
});

describe('profitOnCostPct', () => {
  it('lãi ÷ vốn × 100, khác biên lãi gộp (lãi ÷ doanh thu)', () => {
    const t = { ...emptyTotals(21), totalCostUsd: 3528.32, totalRevenueUsd: 4047.1, grossMarginUsd: 518.78 };
    expect(profitOnCostPct(t)).toBeCloseTo(14.703, 2);
    expect((t.grossMarginUsd / t.totalRevenueUsd) * 100).toBeCloseTo(12.818, 2);
  });

  it('chưa có vốn → 0', () => {
    expect(profitOnCostPct(emptyTotals())).toBe(0);
  });
});
