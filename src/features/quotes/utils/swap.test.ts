import { describe, expect, it } from 'vitest';
import { addOptionVariant, removeOption, renameOption } from './option-ops';
import { computeQuotation } from './pricing';
import { ctxWith, hotel, makeItem, makeQuote, rateChoice as choice } from './pricing.fixtures';
import { lineOption, swapDeltas, swapItem } from './swap';
import { optionNames, planOptions } from './tour-options';

const AT = '2026-10-06T08:00:00.000Z';

/** Xe 29 chỗ (giá bán sửa tay 84) + ăn tối + KS A/B. */
function quote() {
  return makeQuote([
    makeItem({
      id: 'bus',
      serviceType: 'vehicle',
      supplierId: 'sup-vtr',
      serviceName: 'Sân bay Nội Bài – Hà Nội',
      sourceCellId: 'c29',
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
    makeItem({
      id: 'dinner',
      quantity: 21,
      snapshot: {
        currency: 'USD',
        net: 12,
        focPolicy: null,
        singleSupplement: null,
        extraKmPrice: null,
        capturedAt: '',
      },
    }),
    hotel('ic', 3_068_000, { dayNo: 1 }),
    hotel('nov', 2_080_000, { dayNo: 1, option: 'B' }),
  ]);
}

describe('Đổi lựa chọn tại chỗ (CAP-21)', () => {
  const bus45 = choice({ cellId: 'c45', serviceItemId: 'svc-45', net: 2_600_000, seats: 45 });
  const other = choice({ cellId: 'cx', serviceName: 'Hà Nội – Hạ Long', net: 5_460_000 });

  it('Δ vốn, Δ giá/pax, lãi % sau đổi — giá bán dòng mới theo markup', () => {
    const q = quote();
    const preview = swapDeltas(q, ctxWith(), 'bus', [bus45, other], AT);
    const row = preview.rows.find((r) => r.choice.cellId === 'c45')!;
    // Vốn 75 → 100 (2.600.000 / 26.000); bán 84 (tay) → 115 (100 × 1,15)
    expect(row.costDeltaUsd).toBe(25);
    expect(row.perPaxDeltaUsd).toBeCloseTo(31 / 20, 1);
    const after = computeQuotation(swapItem(q, 'bus', bus45, AT), ctxWith()).totals;
    expect(row.marginPct).toBeCloseTo(after.marginPct, 6);
    expect(preview.option).toBe('A');
  });

  it('cùng tuyến xếp trước, ô đang dùng bị bỏ khỏi danh sách', () => {
    const current = choice({ cellId: 'c29', net: 1_950_000, seats: 29 });
    const rows = swapDeltas(quote(), ctxWith(), 'bus', [other, current, bus45], AT).rows;
    expect(rows.map((r) => r.choice.cellId)).toEqual(['c45', 'cx']);
    expect(rows[0].sameFamily).toBe(true);
  });

  it('đổi lấy snapshot mới, xoá giá sửa tay và quyết định bỏ áp quy tắc của dòng cũ', () => {
    const q = { ...quote(), ruleDecisions: [{ itemId: 'bus', ruleId: 'r1', enabled: false, reason: 'x' }] };
    const next = swapItem(q, 'bus', bus45, AT);
    const bus = next.items.find((i) => i.id === 'bus')!;
    expect(bus).toMatchObject({ sourceCellId: 'c45', quotedUnitUsd: null, focQty: null, quantity: 1 });
    expect(bus.snapshot).toMatchObject({ net: 2_600_000, capturedAt: AT });
    expect(next.ruleDecisions).toEqual([]);
  });

  it('dòng KS B không thuộc tổng phương án A → Δ tính trên phương án B', () => {
    expect(lineOption(quote(), 'nov')).toBe('B');
    expect(lineOption(quote(), 'ic')).toBe('A');
    expect(lineOption(quote(), 'dinner')).toBe('A');
  });
});

describe('Phương án tour (CAP-22)', () => {
  const dinner2 = choice({
    cellId: 'd2',
    serviceType: 'restaurant',
    supplierId: 'sup-ml',
    supplierName: 'Madame Lân',
    serviceName: 'Set menu hải sản',
    currency: 'USD',
    net: 15,
  });

  it('"Thêm làm phương án" ở dòng ăn tối: B dùng ăn tối mới, A giữ ăn tối cũ', () => {
    const { quote: q, itemId } = addOptionVariant(quote(), 'dinner', dinner2, 'B', AT, 'v1');
    const plans = planOptions(q);
    expect(plans.find((p) => p.code === 'A')!.itemIds).toEqual(['bus', 'dinner', 'ic']);
    expect(plans.find((p) => p.code === 'B')!.itemIds).toEqual(['bus', 'v1', 'nov']);
    expect(q.items.find((i) => i.id === itemId)).toMatchObject({
      option: 'B',
      slotId: 'dinner',
      quantity: 21,
    });
    // Thêm lại vào B ở cùng nhóm → thay dòng cũ của B, không nhân đôi.
    const again = addOptionVariant(q, 'dinner', { ...dinner2, cellId: 'd3' }, 'B', AT, 'v2').quote;
    expect(again.items.filter((i) => i.option === 'B').map((i) => i.id)).toEqual(['nov', 'v2']);
  });

  it('phương án mới C, đặt tên, xoá phương án kèm dòng riêng', () => {
    const { quote: q } = addOptionVariant(quote(), 'dinner', dinner2, 'C', AT, 'v1');
    const named = renameOption(q, 'C', '  4★ trung tâm ');
    expect(optionNames(named).get('C')).toBe('4★ trung tâm');
    const calc = computeQuotation({ ...named, selectedOption: 'C' }, ctxWith());
    expect(calc.validOptionCount).toBe(3);
    const removed = removeOption({ ...named, selectedOption: 'C' }, 'C');
    expect(removed.items.some((i) => i.id === 'v1')).toBe(false);
    expect(removed.selectedOption).toBe('A');
    expect(() => removeOption(named, 'A')).toThrow();
  });
});
