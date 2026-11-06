import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { adminService } from '@/features/admin/services/admin.service';
import { quotationService } from '@/features/quotes/services/quotation.service';
import { computeQuotation } from '@/features/quotes/utils/pricing';
import { ruleService } from './rule.service';
import type { PriceRuleInput } from './rule.types';

/** BG-2026-0142: Furama Deluxe đêm Thứ Bảy 12/12/2026 (Ngày 3), 140 US$/phòng (5★ quốc tế, Đà Nẵng). */
async function bg0142() {
  const quote = (await quotationService.list({})).find((r) => r.quote.code === 'BG-2026-0142')!.quote;
  const ctx = await ruleService.getPricingContext(quote.departureDate);
  const calc = computeQuotation(quote, ctx);
  const furamaSat = quote.items.find((i) => i.supplierId === 'sup-furama' && i.dayNo === 3)!;
  return { quote, calc, furamaSat: calc.items.find((c) => c.itemId === furamaSat.id)! };
}

const weekendRule = (over: Partial<PriceRuleInput> = {}): PriceRuleInput => ({
  name: 'Phụ thu đêm Thứ Bảy +5% 5★ quốc tế',
  kind: 'surcharge',
  status: 'active',
  value: { mode: 'percent', amount: 5 },
  serviceTypes: ['hotel'],
  conditions: [
    { attribute: 'star_tier', operator: 'in', values: ['st-5i'] },
    { attribute: 'weekday', operator: 'in', values: ['6'] },
  ],
  validFrom: '2026-10-01',
  validTo: '2027-06-30',
  ...over,
});

describe('Quy tắc giá nối vào bộ tính báo giá (kho mock dùng chung)', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-minh');
  });

  it('quy tắc cuối tuần có sẵn: Furama đêm thứ 7 140,00 → 161,00', async () => {
    const { furamaSat } = await bg0142();
    const adj = furamaSat.adjustments.find((a) => a.ruleId === 'rule-weekend');
    expect(adj).toMatchObject({ unitBeforeUsd: 140, unitAfterUsd: 161, enabled: true });
  });

  it('tạo quy tắc cuối tuần mới → dòng điều chỉnh mới dưới Furama; tạm tắt → biến mất', async () => {
    const before = await bg0142();
    const rule = await ruleService.saveRule(weekendRule());
    expect(rule.code).toMatch(/^QT-\d{3}$/);

    const after = await bg0142();
    const adj = after.furamaSat.adjustments.find((a) => a.ruleId === rule.id);
    expect(adj).toMatchObject({
      unitBeforeUsd: 140,
      unitAfterUsd: 147,
      basis: expect.stringContaining('12/12'),
    });
    expect(after.calc.totals.totalCostUsd).toBeGreaterThan(before.calc.totals.totalCostUsd);
    // Novotel 4★ cùng đêm không bị áp.
    const novotel = after.quote.items.find((i) => i.supplierId === 'sup-novotel' && i.dayNo === 3)!;
    expect(
      after.calc.items.find((c) => c.itemId === novotel.id)!.adjustments.some((a) => a.ruleId === rule.id),
    ).toBe(false);
    expect(after.calc.appliedRules.map((r) => r.ruleId)).toContain(rule.id);

    await ruleService.setRuleStatus(rule.id, 'paused');
    const paused = await bg0142();
    expect(paused.furamaSat.adjustments.some((a) => a.ruleId === rule.id)).toBe(false);
    expect(paused.calc.totals.totalCostUsd).toBe(before.calc.totals.totalCostUsd);
  });

  it('điều kiện mới: khu vực, số đêm tour, sự kiện', async () => {
    const region = await ruleService.saveRule(
      weekendRule({
        name: 'Đà Nẵng +2%',
        value: { mode: 'percent', amount: 2 },
        conditions: [{ attribute: 'region', operator: 'in', values: ['rg-dn'] }],
      }),
    );
    const nights = await ruleService.saveRule(
      weekendRule({ name: 'Tour ≥ 6 đêm', conditions: [{ attribute: 'nights', operator: 'gte', value: 6 }] }),
    );
    const noel = await ruleService.saveRule(
      weekendRule({
        name: 'Giáng sinh +10%',
        conditions: [{ attribute: 'event', operator: 'in', values: ['noel'] }],
      }),
    );
    const { furamaSat } = await bg0142();
    const ids = furamaSat.adjustments.map((a) => a.ruleId);
    expect(ids).toContain(region.id); // Furama ở Đà Nẵng
    expect(ids).not.toContain(nights.id); // tour 4 đêm
    expect(ids).not.toContain(noel.id); // 12/12 ngoài Giáng sinh
  });

  it('mỗi lần ghi quy tắc thêm một dòng Nhật ký có thay đổi theo trường', async () => {
    const rule = await ruleService.saveRule(weekendRule());
    await ruleService.saveRule({ ...weekendRule(), value: { mode: 'percent', amount: 8 } }, rule.id);
    setSessionUserId('u-quan');
    const [latest] = await adminService.listAuditLogs({ area: 'rules' });
    expect(latest.action).toBe('sửa quy tắc');
    expect(latest.changes).toEqual([{ field: 'Giá trị', before: '+5%', after: '+8%' }]);
  });

  it('chặn ghi khi % ngoài khoảng', async () => {
    await expect(
      ruleService.saveRule(weekendRule({ value: { mode: 'percent', amount: 150 } })),
    ).rejects.toThrow('Nhập % từ −99 đến 100');
  });

  it('tạo, sửa và lưu quy tắc xe (vehicle) với đúng một vùng miền', async () => {
    const vehicleRule = await ruleService.saveRule({
      name: 'Phụ thu xe miền Bắc +10%',
      kind: 'surcharge',
      status: 'active',
      value: { mode: 'percent', amount: 10 },
      serviceTypes: ['vehicle'],
      conditions: [
        { attribute: 'region', operator: 'in', values: ['101'] },
        { attribute: 'weekday', operator: 'in', values: ['5', '6'] },
      ],
      validFrom: '2026-06-01',
      validTo: '2026-08-31',
    });
    expect(vehicleRule.code).toMatch(/^QT-\d{3}$/);
    expect(vehicleRule.serviceTypes).toEqual(['vehicle']);
    expect(vehicleRule.kind).toBe('surcharge');
    expect(vehicleRule.conditions).toEqual([
      { attribute: 'region', operator: 'in', values: ['101'] },
      { attribute: 'weekday', operator: 'in', values: ['5', '6'] },
    ]);

    const updated = await ruleService.saveRule(
      {
        ...vehicleRule,
        value: { mode: 'percent', amount: 12 },
      },
      vehicleRule.id,
    );
    expect(updated.value.amount).toBe(12);
  });
});
